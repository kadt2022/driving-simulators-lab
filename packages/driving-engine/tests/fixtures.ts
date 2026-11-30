import {
  createStandingState,
  type DriveCommandSource,
  type DriveCommands,
  type FixedStepConfig,
  type VehicleSpec,
  type VehicleState,
} from '../src/index';

export const TEST_SPEC: VehicleSpec = {
  wheelbaseMeters: 2.8,
  wheelRadiusMeters: 0.35,
  maxSteerAngleRadians: 0.5,
  steerSpeedReferenceMetersPerSecond: 15,
  maxForwardSpeedMetersPerSecond: 50,
  maxReverseSpeedMetersPerSecond: 6,
  maxAccelerationMetersPerSecondSquared: 4,
  maxBrakeDecelerationMetersPerSecondSquared: 9,
  coastDecelerationMetersPerSecondSquared: 0.5,
};

export const TEST_TIMING: FixedStepConfig = {
  fixedStepSeconds: 1 / 60,
  maxFrameSeconds: 0.25,
  maxStepsPerFrame: 10,
};

export function commands(overrides: Partial<DriveCommands> = {}): DriveCommands {
  return { throttle: 0, brake: 0, steering: 0, gear: 'drive', ...overrides };
}

export function movingState(speedMetersPerSecond: number): VehicleState {
  return { ...createStandingState(), speedMetersPerSecond };
}

export function constantSource(value: DriveCommands): DriveCommandSource & { reads: number } {
  const source = {
    reads: 0,
    read(): DriveCommands {
      source.reads += 1;
      return value;
    },
  };
  return source;
}
