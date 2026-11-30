export type WheelId = 'front-left' | 'front-right' | 'rear-left' | 'rear-right';

/** `spin` parts roll and steer with the wheel; `steer-only` parts steer but do not roll. */
export type WheelPartRole = 'spin' | 'steer-only';

export interface WheelPartClass {
  readonly wheel: WheelId;
  readonly role: WheelPartRole;
}

const SPIN_PARTS = [
  'Performance tire',
  'Sidewall bead',
  'Ventilated brake rotor',
  'Rotor polished edge',
  'Forged center barrel',
  'Turbine forged spoke',
  'Wheel center cap',
  'Wheel bolt',
] as const;

const STEER_ONLY_PARTS = ['Satin brake caliper'] as const;

const WHEEL_SUFFIX = /\s(front|rear)-(left|right)(?:\.\d+)?$/;

/**
 * Recognises the pieces of a wheel in the flat Vela S model from their node names.
 * Anything else, such as the painted arch lip, belongs to the body and returns null.
 */
export function classifyWheelPart(nodeName: string): WheelPartClass | null {
  const suffix = WHEEL_SUFFIX.exec(nodeName);
  if (suffix === null) {
    return null;
  }
  const wheel = `${suffix[1]}-${suffix[2]}` as WheelId;
  const base = nodeName.slice(0, suffix.index);
  if ((SPIN_PARTS as readonly string[]).includes(base)) {
    return { wheel, role: 'spin' };
  }
  if ((STEER_ONLY_PARTS as readonly string[]).includes(base)) {
    return { wheel, role: 'steer-only' };
  }
  return null;
}

export function isFrontWheel(wheel: WheelId): boolean {
  return wheel === 'front-left' || wheel === 'front-right';
}

export const WHEEL_IDS: readonly WheelId[] = [
  'front-left',
  'front-right',
  'rear-left',
  'rear-right',
];

const STEERING_WHEEL_PART = /^(Leather wrapped steering wheel|Steering wheel )/;

/**
 * The steering wheel of the Vela S model lies flat in its file. Its rim, hub, spokes and
 * crest are recognised by name so the renderer can stand them up and turn them.
 */
export function isSteeringWheelPart(nodeName: string): boolean {
  return STEERING_WHEEL_PART.test(nodeName);
}
