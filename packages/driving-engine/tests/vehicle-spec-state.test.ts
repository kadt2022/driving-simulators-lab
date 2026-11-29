import { describe, expect, it } from 'vitest';
import {
  assertValidVehicleSpec,
  createStandingState,
  interpolateVehicleState,
  type VehicleSpec,
} from '../src/index';
import { TEST_SPEC } from './fixtures';

describe('assertValidVehicleSpec', () => {
  it('accepts a valid specification', () => {
    expect(() => assertValidVehicleSpec(TEST_SPEC)).not.toThrow();
  });

  it.each(Object.keys(TEST_SPEC) as (keyof VehicleSpec)[])('rejects a zero %s', (field) => {
    expect(() => assertValidVehicleSpec({ ...TEST_SPEC, [field]: 0 })).toThrow(RangeError);
  });

  it('rejects a steering angle of a right angle or more', () => {
    expect(() => assertValidVehicleSpec({ ...TEST_SPEC, maxSteerAngleRadians: 1.6 })).toThrow(
      RangeError,
    );
  });
});

describe('vehicle state', () => {
  it('creates a frozen standing state at a given pose', () => {
    const state = createStandingState({
      positionXMeters: 3,
      positionYMeters: -2,
      headingRadians: 0.5,
    });
    expect(state).toEqual({
      positionXMeters: 3,
      positionYMeters: -2,
      headingRadians: 0.5,
      speedMetersPerSecond: 0,
      steerAngleRadians: 0,
      wheelRotationRadians: 0,
    });
    expect(Object.isFrozen(state)).toBe(true);
  });

  it('rejects a non-finite pose', () => {
    expect(() =>
      createStandingState({ positionXMeters: Number.NaN, positionYMeters: 0, headingRadians: 0 }),
    ).toThrow(RangeError);
  });

  it('interpolates linearly and saturates the factor', () => {
    const previous = createStandingState();
    const current = { ...previous, positionXMeters: 10, speedMetersPerSecond: 4 };
    expect(interpolateVehicleState(previous, current, 0.25).positionXMeters).toBeCloseTo(2.5);
    expect(interpolateVehicleState(previous, current, 5).positionXMeters).toBe(10);
    expect(interpolateVehicleState(previous, current, -1).positionXMeters).toBe(0);
  });
});
