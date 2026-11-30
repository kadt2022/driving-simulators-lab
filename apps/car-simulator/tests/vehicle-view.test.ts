import { describe, expect, it } from 'vitest';
import { createStandingState, type VehicleState } from '@yamba/driving-engine';
import type { VehicleRig } from '../src/rendering/vehicle-model';
import { VehicleView } from '../src/rendering/vehicle-view';
import { WHEEL_IDS } from '../src/rendering/wheel-parts';

interface FakeNode {
  position: { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
  rotation: { x: number; y: number; z: number };
}

function fakeNode(): FakeNode {
  const node: FakeNode = {
    position: {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) {
        node.position.x = x;
        node.position.y = y;
        node.position.z = z;
      },
    },
    rotation: { x: 0, y: 0, z: 0 },
  };
  return node;
}

function fakeRig() {
  const root = fakeNode();
  const wheels = Object.fromEntries(
    WHEEL_IDS.map((id) => [id, { steer: fakeNode(), spin: fakeNode() }]),
  );
  const steeringWheel = fakeNode();
  return {
    rig: { root, wheels, steeringWheel } as unknown as VehicleRig,
    root,
    wheels,
    steeringWheel,
  };
}

const STATE: VehicleState = {
  ...createStandingState(),
  positionXMeters: 12,
  positionYMeters: 3,
  headingRadians: 0.4,
  speedMetersPerSecond: 9,
  steerAngleRadians: 0.25,
  wheelRotationRadians: 7.5,
};

describe('VehicleView', () => {
  it('moves the vehicle root to the converted position and heading', () => {
    const { rig, root } = fakeRig();
    new VehicleView(rig).apply(STATE);
    expect(root.position.x).toBe(-3);
    expect(root.position.z).toBe(12);
    expect(root.position.y).toBe(0);
    expect(root.rotation.y).toBeCloseTo(-0.4);
  });

  it('rolls all four wheels by the same angle', () => {
    const { rig, wheels } = fakeRig();
    new VehicleView(rig).apply(STATE);
    for (const id of WHEEL_IDS) {
      expect(wheels[id]?.spin.rotation.x).toBe(7.5);
    }
  });

  it('steers the front wheels only, in the direction of the heading convention', () => {
    const { rig, wheels } = fakeRig();
    new VehicleView(rig).apply(STATE);
    expect(wheels['front-left']?.steer.rotation.y).toBeCloseTo(-0.25);
    expect(wheels['front-right']?.steer.rotation.y).toBeCloseTo(-0.25);
    expect(wheels['rear-left']?.steer.rotation.y).toBe(0);
    expect(wheels['rear-right']?.steer.rotation.y).toBe(0);
  });

  it('turns the steering wheel with the steering, opposite to a left turn angle', () => {
    const { rig, steeringWheel } = fakeRig();
    new VehicleView(rig).apply(STATE);
    expect(steeringWheel.rotation.y).toBeCloseTo(-0.25 * 12);
  });

  it('copes with a vehicle that has no steering wheel', () => {
    const { rig } = fakeRig();
    const withoutWheel = { ...rig, steeringWheel: null } as unknown as VehicleRig;
    expect(() => new VehicleView(withoutWheel).apply(STATE)).not.toThrow();
  });
});
