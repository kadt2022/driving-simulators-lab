import type { VehicleState } from '@yamba/driving-engine';
import { STEERING_WHEEL } from '../config/vela-s';
import { domainHeadingToBabylonYaw, domainToBabylonPosition } from './coordinate-mapping';
import type { VehicleRig } from './vehicle-model';
import { isFrontWheel, WHEEL_IDS } from './wheel-parts';

/** Applies a simulated vehicle state to the 3D model. Holds no simulation logic. */
export class VehicleView {
  private readonly rig: VehicleRig;

  constructor(rig: VehicleRig) {
    this.rig = rig;
  }

  apply(state: VehicleState): void {
    const position = domainToBabylonPosition(state.positionXMeters, state.positionYMeters, 0);
    this.rig.root.position.set(position.x, position.y, position.z);
    this.rig.root.rotation.y = domainHeadingToBabylonYaw(state.headingRadians);

    if (this.rig.steeringWheel !== null) {
      // A left turn (positive angle) turns the wheel counter-clockwise as the driver sees it.
      this.rig.steeringWheel.rotation.y = -state.steerAngleRadians * STEERING_WHEEL.ratio;
    }

    for (const id of WHEEL_IDS) {
      const wheel = this.rig.wheels[id];
      wheel.spin.rotation.x = state.wheelRotationRadians;
      if (isFrontWheel(id)) {
        wheel.steer.rotation.y = domainHeadingToBabylonYaw(state.steerAngleRadians);
      }
    }
  }
}
