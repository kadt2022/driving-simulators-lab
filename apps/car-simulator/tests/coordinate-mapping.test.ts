import { describe, expect, it } from 'vitest';
import { VELA_S_MODEL, VELA_S_SPEC } from '../src/config/vela-s';
import {
  blenderModelPointToVehicleFrame,
  domainHeadingToBabylonYaw,
  domainToBabylonPosition,
} from '../src/rendering/coordinate-mapping';

describe('domain to Babylon conversion', () => {
  it('maps forward to +Z, left to -X and up to +Y', () => {
    const ahead = domainToBabylonPosition(10, 0, 0);
    expect(ahead.z).toBe(10);
    expect(ahead.x).toBeCloseTo(0);
    const left = domainToBabylonPosition(0, 3, 0);
    expect(left.x).toBe(-3);
    expect(left.z).toBeCloseTo(0);
    const up = domainToBabylonPosition(0, 0, 2);
    expect(up.y).toBe(2);
  });

  it('turns a left turn into a counter-clockwise rotation seen from above', () => {
    expect(domainHeadingToBabylonYaw(0.5)).toBe(-0.5);
    // Babylon forward after a yaw: (sin yaw, cos yaw). A left turn must point towards -X.
    const yaw = domainHeadingToBabylonYaw(Math.PI / 2);
    expect(Math.sin(yaw)).toBeCloseTo(-1);
    expect(Math.cos(yaw)).toBeCloseTo(0);
  });
});

describe('Vela S model reference points', () => {
  const rearAxle = VELA_S_MODEL.rearAxleBlenderX;

  it('puts the rear axle at the origin and the front axle one wheelbase ahead', () => {
    expect(blenderModelPointToVehicleFrame(rearAxle, 0, 0.385, rearAxle).z).toBeCloseTo(0);
    const front = blenderModelPointToVehicleFrame(-1.52, 0, 0.385, rearAxle);
    expect(front.z).toBeCloseTo(VELA_S_SPEC.wheelbaseMeters);
    expect(front.y).toBeCloseTo(VELA_S_SPEC.wheelRadiusMeters);
  });

  it('places the driver on the right, inside the cabin and above the seat', () => {
    const eye = VELA_S_MODEL.driverEyeBlender;
    const point = blenderModelPointToVehicleFrame(eye.x, eye.y, eye.z, rearAxle);
    expect(point.x).toBeGreaterThan(0);
    expect(point.x).toBeLessThan(0.97);
    expect(point.y).toBeGreaterThan(1);
    expect(point.y).toBeLessThan(1.4);
    expect(point.z).toBeGreaterThan(0.5);
    expect(point.z).toBeLessThan(VELA_S_SPEC.wheelbaseMeters);
  });
});
