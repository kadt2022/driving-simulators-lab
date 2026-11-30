import type { FixedStepConfig, VehiclePose, VehicleSpec } from '@yamba/driving-engine';

/** Handling of the Vela S, in SI units. */
export const VELA_S_SPEC: VehicleSpec = {
  wheelbaseMeters: 2.84,
  wheelRadiusMeters: 0.385,
  maxSteerAngleRadians: 0.55,
  steerSpeedReferenceMetersPerSecond: 14,
  maxForwardSpeedMetersPerSecond: 55,
  maxReverseSpeedMetersPerSecond: 6,
  maxAccelerationMetersPerSecondSquared: 4,
  maxBrakeDecelerationMetersPerSecondSquared: 9,
  coastDecelerationMetersPerSecondSquared: 0.6,
};

export const SIMULATION_TIMING: FixedStepConfig = {
  fixedStepSeconds: 1 / 60,
  maxFrameSeconds: 0.25,
  maxStepsPerFrame: 8,
};

/** Start in the right-hand lane (the lane centre is 2 m to the right of the road axis). */
export const START_POSE: VehiclePose = {
  positionXMeters: 0,
  positionYMeters: -2,
  headingRadians: 0,
};

/** Served by the local development server only; never copied into dist/. */
export const VELA_S_MODEL_URL = '/models/vela-s.glb';

/**
 * Reference points of the official Vela S model, in its Blender frame
 * (forward is -X, lateral Y, up Z). The rear axle is the vehicle origin.
 */
export const VELA_S_MODEL = {
  rearAxleBlenderX: 1.32,
  driverEyeBlender: { x: -0.16, y: 0.34, z: 1.2 },
} as const;

/** Rough envelope used by the stand-in vehicle when the model is missing. */
export const PLACEHOLDER_BODY = {
  lengthMeters: 4.85,
  widthMeters: 1.95,
  heightMeters: 1.0,
  groundClearanceMeters: 0.25,
  rearOverhangMeters: 1.08,
  wheelWidthMeters: 0.2,
  wheelTrackHalfMeters: 0.8,
} as const;

export const CHASE_CAMERA = {
  distanceBehindMeters: 8,
  heightMeters: 2.8,
  lookAheadMeters: 4,
  lookHeightMeters: 1.1,
  followRatePerSecond: 4,
  fieldOfViewRadians: 0.9,
} as const;

/** Opacity of the glazing: 0 is fully transparent, 1 fully opaque. */
export const GLASS_ALPHA = 0.68;

/** Direction the sunlight travels: high in the sky, ahead and slightly to the left. */
export const SUN_DIRECTION = { x: 0.3, y: -0.7, z: -0.55 } as const;

/**
 * The model's steering wheel lies flat in its file: it is stood up by tilting it about the
 * lateral axis so its face looks at the driver, then turned with the steering.
 */
export const STEERING_WHEEL = {
  tiltRadians: -1.134,
  /** Steering wheel rotation for one radian of front wheel angle. */
  ratio: 12,
  /** Size of the rim and spokes relative to the model, which is slightly oversized. */
  scale: 0.85,
} as const;

/** Interior colours replacing the model's saddle brown: black leather with blue accents. */
export const INTERIOR_THEME = {
  recolor: {
    'Saddle leather': [0.02, 0.026, 0.045],
    'Ivory leather stitching': [0.05, 0.2, 0.62],
  },
  steeringTrim: [0.035, 0.04, 0.05],
} as const;

export const DRIVER_CAMERA = {
  fieldOfViewRadians: 1.2,
  /** Looks slightly down so the steering wheel and the dashboard are in view. */
  pitchRadians: 0.38,
  nearMeters: 0.1,
  farMeters: 2500,
} as const;
