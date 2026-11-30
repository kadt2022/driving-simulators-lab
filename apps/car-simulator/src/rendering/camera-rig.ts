import { FreeCamera, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import type { VehicleState } from '@yamba/driving-engine';
import { CHASE_CAMERA, DRIVER_CAMERA } from '../config/vela-s';
import type { CameraKind } from '../ui/hud';
import { domainHeadingToBabylonYaw, domainToBabylonPosition } from './coordinate-mapping';

function shortestAngle(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/**
 * Chase camera and driver camera. The chase camera keeps its distance exactly but swings
 * smoothly behind the vehicle in corners; the driver camera is fixed to the vehicle.
 */
export class CameraRig {
  private readonly scene: Scene;
  private readonly chase: FreeCamera;
  private readonly driver: FreeCamera;
  private active: CameraKind = 'chase';
  private chaseYaw = 0;

  constructor(scene: Scene, vehicleRoot: TransformNode, driverEye: Vector3) {
    this.scene = scene;
    this.chase = new FreeCamera('chase-camera', new Vector3(0, 3, -8), scene);
    this.chase.fov = CHASE_CAMERA.fieldOfViewRadians;
    this.chase.minZ = 0.5;
    this.chase.maxZ = 2500;

    this.driver = new FreeCamera('driver-camera', driverEye.clone(), scene);
    this.driver.parent = vehicleRoot;
    this.driver.fov = DRIVER_CAMERA.fieldOfViewRadians;
    this.driver.rotation.x = DRIVER_CAMERA.pitchRadians;
    this.driver.minZ = DRIVER_CAMERA.nearMeters;
    this.driver.maxZ = DRIVER_CAMERA.farMeters;

    this.scene.activeCamera = this.chase;
  }

  get kind(): CameraKind {
    return this.active;
  }

  toggle(): CameraKind {
    this.active = this.active === 'chase' ? 'driver' : 'chase';
    this.scene.activeCamera = this.active === 'chase' ? this.chase : this.driver;
    return this.active;
  }

  /** Puts the chase camera right behind the vehicle with no smoothing. */
  snap(state: VehicleState): void {
    this.chaseYaw = domainHeadingToBabylonYaw(state.headingRadians);
    this.positionChase(state);
  }

  update(state: VehicleState, elapsedSeconds: number): void {
    const vehicleYaw = domainHeadingToBabylonYaw(state.headingRadians);
    const follow = 1 - Math.exp(-CHASE_CAMERA.followRatePerSecond * elapsedSeconds);
    this.chaseYaw += shortestAngle(this.chaseYaw, vehicleYaw) * follow;
    this.positionChase(state);
  }

  private positionChase(state: VehicleState): void {
    const base = domainToBabylonPosition(state.positionXMeters, state.positionYMeters, 0);
    const forwardX = Math.sin(this.chaseYaw);
    const forwardZ = Math.cos(this.chaseYaw);
    this.chase.position.set(
      base.x - forwardX * CHASE_CAMERA.distanceBehindMeters,
      CHASE_CAMERA.heightMeters,
      base.z - forwardZ * CHASE_CAMERA.distanceBehindMeters,
    );
    this.chase.setTarget(
      new Vector3(
        base.x + forwardX * CHASE_CAMERA.lookAheadMeters,
        CHASE_CAMERA.lookHeightMeters,
        base.z + forwardZ * CHASE_CAMERA.lookAheadMeters,
      ),
    );
  }
}
