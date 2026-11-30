import { assertPositive, clamp } from '../numeric';
import type { DriveCommands } from './drive-commands';
import type { VehicleSpec } from './vehicle-spec';
import type { VehicleState } from './vehicle-state';

/** Front wheel angle for a steering command, reduced as speed increases. Left is positive. */
export function steerAngleFor(spec: VehicleSpec, steering: number, speed: number): number {
  const ratio = speed / spec.steerSpeedReferenceMetersPerSecond;
  return (-steering * spec.maxSteerAngleRadians) / (1 + ratio * ratio);
}

/**
 * Speed after one step. The accelerator pushes towards the selected direction and
 * tapers off near the speed limit; braking and coasting only oppose the motion and
 * stop it at zero without reversing it.
 */
function nextSpeed(
  spec: VehicleSpec,
  speed: number,
  commands: DriveCommands,
  dtSeconds: number,
): number {
  const direction = commands.gear === 'drive' ? 1 : -1;
  const limit =
    direction > 0 ? spec.maxForwardSpeedMetersPerSecond : spec.maxReverseSpeedMetersPerSecond;
  const speedAlongSelection = speed * direction;
  const taper = Math.max(0, 1 - Math.max(0, speedAlongSelection) / limit);
  const driven =
    speed +
    direction * commands.throttle * spec.maxAccelerationMetersPerSecondSquared * taper * dtSeconds;

  const coast = commands.throttle === 0 ? spec.coastDecelerationMetersPerSecondSquared : 0;
  const opposing =
    (coast + commands.brake * spec.maxBrakeDecelerationMetersPerSecondSquared) * dtSeconds;
  const slowed = Math.abs(driven) <= opposing ? 0 : driven - Math.sign(driven) * opposing;

  return clamp(slowed, -spec.maxReverseSpeedMetersPerSecond, spec.maxForwardSpeedMetersPerSecond);
}

/**
 * Advances the vehicle by one fixed step with a kinematic bicycle model.
 * Pure function: the input state is never modified.
 */
export function stepVehicle(
  spec: VehicleSpec,
  state: VehicleState,
  commands: DriveCommands,
  dtSeconds: number,
): VehicleState {
  assertPositive('dtSeconds', dtSeconds);

  const speed = nextSpeed(spec, state.speedMetersPerSecond, commands, dtSeconds);
  const averageSpeed = (state.speedMetersPerSecond + speed) / 2;
  const steerAngle = steerAngleFor(spec, commands.steering, speed);

  const yawRate = (averageSpeed / spec.wheelbaseMeters) * Math.tan(steerAngle);
  const middleHeading = state.headingRadians + (yawRate * dtSeconds) / 2;

  return Object.freeze({
    positionXMeters: state.positionXMeters + averageSpeed * Math.cos(middleHeading) * dtSeconds,
    positionYMeters: state.positionYMeters + averageSpeed * Math.sin(middleHeading) * dtSeconds,
    headingRadians: state.headingRadians + yawRate * dtSeconds,
    speedMetersPerSecond: speed,
    steerAngleRadians: steerAngle,
    wheelRotationRadians:
      state.wheelRotationRadians + (averageSpeed * dtSeconds) / spec.wheelRadiusMeters,
  });
}
