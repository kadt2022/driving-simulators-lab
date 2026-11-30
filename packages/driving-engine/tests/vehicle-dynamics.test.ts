import { describe, expect, it } from 'vitest';
import {
  createStandingState,
  stepVehicle,
  steerAngleFor,
  type DriveCommands,
  type VehicleSpec,
  type VehicleState,
} from '../src/index';
import { TEST_SPEC, commands, movingState } from './fixtures';

const DT = 1 / 60;

function run(
  spec: VehicleSpec,
  start: VehicleState,
  input: DriveCommands,
  seconds: number,
): VehicleState {
  let state = start;
  for (let step = 0; step < Math.round(seconds / DT); step += 1) {
    state = stepVehicle(spec, state, input, DT);
  }
  return state;
}

describe('longitudinal dynamics', () => {
  it('accelerates progressively from standstill', () => {
    let state = createStandingState();
    let previousSpeed = 0;
    for (let step = 0; step < 120; step += 1) {
      state = stepVehicle(TEST_SPEC, state, commands({ throttle: 1 }), DT);
      expect(state.speedMetersPerSecond).toBeGreaterThan(previousSpeed);
      previousSpeed = state.speedMetersPerSecond;
    }
    expect(state.speedMetersPerSecond).toBeGreaterThan(6);
    expect(state.speedMetersPerSecond).toBeLessThan(8);
    expect(state.positionXMeters).toBeGreaterThan(0);
  });

  it('tends towards the maximum speed without exceeding it', () => {
    const state = run(TEST_SPEC, createStandingState(), commands({ throttle: 1 }), 200);
    expect(state.speedMetersPerSecond).toBeLessThanOrEqual(
      TEST_SPEC.maxForwardSpeedMetersPerSecond,
    );
    expect(state.speedMetersPerSecond).toBeGreaterThan(
      0.99 * TEST_SPEC.maxForwardSpeedMetersPerSecond,
    );
  });

  it('scales acceleration with the accelerator position', () => {
    const half = run(TEST_SPEC, createStandingState(), commands({ throttle: 0.5 }), 1);
    const full = run(TEST_SPEC, createStandingState(), commands({ throttle: 1 }), 1);
    expect(half.speedMetersPerSecond).toBeCloseTo(full.speedMetersPerSecond / 2, 1);
  });

  it('brakes to a complete stop without reversing', () => {
    let state = movingState(20);
    for (let step = 0; step < 600; step += 1) {
      state = stepVehicle(TEST_SPEC, state, commands({ brake: 1 }), DT);
      expect(state.speedMetersPerSecond).toBeGreaterThanOrEqual(0);
    }
    expect(state.speedMetersPerSecond).toBe(0);
    const stopped = stepVehicle(TEST_SPEC, state, commands({ brake: 1 }), DT);
    expect(stopped.positionXMeters).toBe(state.positionXMeters);
  });

  it('brakes with the configured deceleration', () => {
    const state = run(TEST_SPEC, movingState(20), commands({ brake: 1 }), 1);
    expect(state.speedMetersPerSecond).toBeCloseTo(20 - 9 - 0.5, 1);
  });

  it('coasts to a stop when the accelerator is released', () => {
    const state = run(TEST_SPEC, movingState(10), commands(), 1);
    expect(state.speedMetersPerSecond).toBeCloseTo(9.5, 1);
    expect(run(TEST_SPEC, movingState(10), commands(), 60).speedMetersPerSecond).toBe(0);
  });

  it('reverses with the reverse selector and respects the reverse limit', () => {
    const state = run(
      TEST_SPEC,
      createStandingState(),
      commands({ throttle: 1, gear: 'reverse' }),
      30,
    );
    expect(state.speedMetersPerSecond).toBeLessThan(0);
    expect(state.speedMetersPerSecond).toBeGreaterThanOrEqual(
      -TEST_SPEC.maxReverseSpeedMetersPerSecond,
    );
    expect(state.positionXMeters).toBeLessThan(0);
  });

  it('slows down, then reverses, when reverse is selected while rolling forward', () => {
    let state = movingState(5);
    let previous = state.speedMetersPerSecond;
    for (let step = 0; step < 240; step += 1) {
      state = stepVehicle(TEST_SPEC, state, commands({ throttle: 1, gear: 'reverse' }), DT);
      expect(state.speedMetersPerSecond).toBeLessThanOrEqual(previous);
      previous = state.speedMetersPerSecond;
    }
    expect(state.speedMetersPerSecond).toBeLessThan(0);
  });

  it('lets the brake overcome the accelerator', () => {
    const state = run(TEST_SPEC, movingState(10), commands({ throttle: 1, brake: 1 }), 3);
    expect(state.speedMetersPerSecond).toBe(0);
  });
});

describe('steering and kinematics', () => {
  it('turns right for a positive steering command', () => {
    const state = run(TEST_SPEC, movingState(10), commands({ steering: 1, throttle: 0.4 }), 2);
    expect(state.headingRadians).toBeLessThan(0);
    expect(state.positionYMeters).toBeLessThan(0);
    expect(state.steerAngleRadians).toBeLessThan(0);
  });

  it('turns left for a negative steering command', () => {
    const state = run(TEST_SPEC, movingState(10), commands({ steering: -1, throttle: 0.4 }), 2);
    expect(state.headingRadians).toBeGreaterThan(0);
    expect(state.positionYMeters).toBeGreaterThan(0);
    expect(state.steerAngleRadians).toBeGreaterThan(0);
  });

  it('goes straight without steering', () => {
    const forward = run(TEST_SPEC, movingState(10), commands({ throttle: 0.4 }), 2);
    expect(forward.headingRadians).toBe(0);
    expect(forward.positionYMeters).toBe(0);
  });

  it('reduces the steering angle as speed increases', () => {
    const atRest = steerAngleFor(TEST_SPEC, -1, 0);
    expect(atRest).toBeCloseTo(TEST_SPEC.maxSteerAngleRadians);
    expect(steerAngleFor(TEST_SPEC, -1, TEST_SPEC.steerSpeedReferenceMetersPerSecond)).toBeCloseTo(
      atRest / 2,
    );
  });

  it('follows the bicycle model yaw rate', () => {
    const spec = { ...TEST_SPEC, coastDecelerationMetersPerSecondSquared: 1e-9 };
    const state = stepVehicle(spec, movingState(8), commands({ steering: -0.6 }), DT);
    const expected =
      (state.speedMetersPerSecond / spec.wheelbaseMeters) * Math.tan(state.steerAngleRadians) * DT;
    expect(state.headingRadians).toBeCloseTo(expected, 9);
  });

  it('turns with the radius given by the wheelbase and the steering angle', () => {
    const spec = {
      ...TEST_SPEC,
      coastDecelerationMetersPerSecondSquared: 1e-9,
      steerSpeedReferenceMetersPerSecond: 1e6,
    };
    let state = movingState(8);
    for (let step = 0; step < 6000 && state.headingRadians < Math.PI; step += 1) {
      state = stepVehicle(spec, state, commands({ steering: -1 }), DT);
    }
    const radius = spec.wheelbaseMeters / Math.tan(spec.maxSteerAngleRadians);
    // After a half turn the vehicle is one diameter away, sideways, from where it started.
    expect(Math.abs(state.positionYMeters)).toBeCloseTo(2 * radius, 0);
  });

  it('rolls the wheels in proportion to the distance travelled', () => {
    const spec = { ...TEST_SPEC, coastDecelerationMetersPerSecondSquared: 1e-9 };
    const state = run(spec, movingState(10), commands(), 2);
    expect(state.wheelRotationRadians).toBeCloseTo(
      state.positionXMeters / spec.wheelRadiusMeters,
      3,
    );
  });

  it('turns the wheels backwards in reverse', () => {
    const state = run(
      TEST_SPEC,
      createStandingState(),
      commands({ throttle: 1, gear: 'reverse' }),
      2,
    );
    expect(state.wheelRotationRadians).toBeLessThan(0);
  });

  it('never modifies the input state and returns a frozen state', () => {
    const before = movingState(10);
    const copy = { ...before };
    const after = stepVehicle(TEST_SPEC, before, commands({ throttle: 1 }), DT);
    expect(before).toEqual(copy);
    expect(Object.isFrozen(after)).toBe(true);
  });

  it('rejects a non-positive time step', () => {
    expect(() => stepVehicle(TEST_SPEC, createStandingState(), commands(), 0)).toThrow(RangeError);
  });
});
