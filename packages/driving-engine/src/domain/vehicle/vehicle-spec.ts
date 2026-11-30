import { assertPositive } from '../numeric';

/** Physical and handling characteristics of a vehicle, all in SI units. */
export interface VehicleSpec {
  readonly wheelbaseMeters: number;
  readonly wheelRadiusMeters: number;
  /** Front wheel angle at standstill, in radians. */
  readonly maxSteerAngleRadians: number;
  /** Speed at which the steering angle is divided by two. */
  readonly steerSpeedReferenceMetersPerSecond: number;
  readonly maxForwardSpeedMetersPerSecond: number;
  readonly maxReverseSpeedMetersPerSecond: number;
  readonly maxAccelerationMetersPerSecondSquared: number;
  readonly maxBrakeDecelerationMetersPerSecondSquared: number;
  /** Deceleration with the accelerator released (rolling and engine resistance). */
  readonly coastDecelerationMetersPerSecondSquared: number;
}

export function assertValidVehicleSpec(spec: VehicleSpec): void {
  assertPositive('wheelbaseMeters', spec.wheelbaseMeters);
  assertPositive('wheelRadiusMeters', spec.wheelRadiusMeters);
  assertPositive('maxSteerAngleRadians', spec.maxSteerAngleRadians);
  assertPositive('steerSpeedReferenceMetersPerSecond', spec.steerSpeedReferenceMetersPerSecond);
  assertPositive('maxForwardSpeedMetersPerSecond', spec.maxForwardSpeedMetersPerSecond);
  assertPositive('maxReverseSpeedMetersPerSecond', spec.maxReverseSpeedMetersPerSecond);
  assertPositive(
    'maxAccelerationMetersPerSecondSquared',
    spec.maxAccelerationMetersPerSecondSquared,
  );
  assertPositive(
    'maxBrakeDecelerationMetersPerSecondSquared',
    spec.maxBrakeDecelerationMetersPerSecondSquared,
  );
  assertPositive(
    'coastDecelerationMetersPerSecondSquared',
    spec.coastDecelerationMetersPerSecondSquared,
  );
  if (spec.maxSteerAngleRadians >= Math.PI / 2) {
    throw new RangeError('maxSteerAngleRadians must be below a right angle');
  }
}
