import { describe, expect, it } from 'vitest';
import {
  classifyWheelPart,
  isFrontWheel,
  isSteeringWheelPart,
  WHEEL_IDS,
} from '../src/rendering/wheel-parts';

describe('classifyWheelPart', () => {
  it.each([
    ['Performance tire front-left', 'front-left', 'spin'],
    ['Turbine forged spoke rear-right.007', 'rear-right', 'spin'],
    ['Wheel bolt front-right.003', 'front-right', 'spin'],
    ['Sidewall bead rear-left.001', 'rear-left', 'spin'],
    ['Ventilated brake rotor front-left', 'front-left', 'spin'],
    ['Satin brake caliper front-right', 'front-right', 'steer-only'],
  ] as const)('recognises %s', (name, wheel, role) => {
    expect(classifyWheelPart(name)).toEqual({ wheel, role });
  });

  it.each([
    'Painted wheel arch lip front-left',
    'VELA S | formed aluminum body',
    'Aluminum pedal.002',
    'Performance tire',
    'Performance tire middle-left',
  ])('leaves %s with the body', (name) => {
    expect(classifyWheelPart(name)).toBeNull();
  });
});

describe('wheel identifiers', () => {
  it('lists the four wheels and tells the front ones apart', () => {
    expect(WHEEL_IDS).toHaveLength(4);
    expect(WHEEL_IDS.filter(isFrontWheel)).toEqual(['front-left', 'front-right']);
  });
});

describe('isSteeringWheelPart', () => {
  it.each([
    'Leather wrapped steering wheel',
    'Steering wheel hub',
    'Steering wheel brushed spoke.001',
    'Steering wheel VELA mark outline',
  ])('recognises %s', (name) => {
    expect(isSteeringWheelPart(name)).toBe(true);
  });

  it.each(['Steering column', 'Performance tire front-left', 'Wheel center cap front-left'])(
    'leaves %s alone',
    (name) => {
      expect(isSteeringWheelPart(name)).toBe(false);
    },
  );
});
