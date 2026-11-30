/**
 * Conversions between the domain frame (ISO 8855: X forward, Y left, Z up, heading
 * counter-clockwise positive) and the Babylon.js frame (left-handed: X right, Y up,
 * Z forward, rotation about Y clockwise positive seen from above).
 *
 * This is the only module that knows both conventions of the vehicle pose.
 */

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export function domainToBabylonPosition(forward: number, left: number, up: number): Point3 {
  return { x: -left, y: up, z: forward };
}

/** Babylon rotation about the vertical axis for a domain heading (left turn positive). */
export function domainHeadingToBabylonYaw(headingRadians: number): number {
  return -headingRadians;
}

/**
 * Position of a point given in the Blender frame of the Vela S model (forward is -X,
 * lateral Y, up Z) expressed in the vehicle frame whose origin is the centre of the
 * rear axle, with X right, Y up and Z forward. The glTF export maps Blender (x, y, z)
 * to glTF (x, z, -y) and the Babylon.js loader flips the X axis, giving (-x, z, -y); the
 * model is then turned by -90 degrees about the vertical so that its front faces +Z.
 */
export function blenderModelPointToVehicleFrame(
  blenderX: number,
  blenderY: number,
  blenderZ: number,
  rearAxleBlenderX: number,
): Point3 {
  return { x: blenderY, y: blenderZ, z: rearAxleBlenderX - blenderX };
}
