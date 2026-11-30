import { assertFinite } from '../numeric';

/**
 * Vehicle state in the domain frame (ISO 8855): X forward, Y left, Z up.
 * Heading is counter-clockwise positive seen from above, so a left turn increases it.
 */
export interface VehicleState {
  readonly positionXMeters: number;
  readonly positionYMeters: number;
  readonly headingRadians: number;
  /** Signed speed along the heading: positive forward, negative in reverse. */
  readonly speedMetersPerSecond: number;
  /** Front wheel angle, positive towards the left. */
  readonly steerAngleRadians: number;
  /** Accumulated rolling angle of the wheels, not wrapped. */
  readonly wheelRotationRadians: number;
}

export interface VehiclePose {
  readonly positionXMeters: number;
  readonly positionYMeters: number;
  readonly headingRadians: number;
}

export const ORIGIN_POSE: VehiclePose = Object.freeze({
  positionXMeters: 0,
  positionYMeters: 0,
  headingRadians: 0,
});

export function createStandingState(pose: VehiclePose = ORIGIN_POSE): VehicleState {
  assertFinite('positionXMeters', pose.positionXMeters);
  assertFinite('positionYMeters', pose.positionYMeters);
  assertFinite('headingRadians', pose.headingRadians);
  return Object.freeze({
    positionXMeters: pose.positionXMeters,
    positionYMeters: pose.positionYMeters,
    headingRadians: pose.headingRadians,
    speedMetersPerSecond: 0,
    steerAngleRadians: 0,
    wheelRotationRadians: 0,
  });
}

/** Linear interpolation between two states, used to smooth rendering between fixed steps. */
export function interpolateVehicleState(
  previous: VehicleState,
  current: VehicleState,
  alpha: number,
): VehicleState {
  const t = Math.min(1, Math.max(0, alpha));
  const mix = (from: number, to: number): number => from + (to - from) * t;
  return Object.freeze({
    positionXMeters: mix(previous.positionXMeters, current.positionXMeters),
    positionYMeters: mix(previous.positionYMeters, current.positionYMeters),
    headingRadians: mix(previous.headingRadians, current.headingRadians),
    speedMetersPerSecond: mix(previous.speedMetersPerSecond, current.speedMetersPerSecond),
    steerAngleRadians: mix(previous.steerAngleRadians, current.steerAngleRadians),
    wheelRotationRadians: mix(previous.wheelRotationRadians, current.wheelRotationRadians),
  });
}
