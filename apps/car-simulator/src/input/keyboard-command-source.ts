import type { DriveCommands, DriveCommandSource, GearSelector } from '@yamba/driving-engine';
import { approachWithRates, type RampRates } from './command-smoothing';
import { bindingForKey, type DriveAction, type DriveAxis } from './key-bindings';

const THROTTLE_RATES: RampRates = { rise: 2.5, fall: 5 };
const BRAKE_RATES: RampRates = { rise: 6, fall: 8 };
const STEERING_RATES: RampRates = { rise: 2.2, fall: 4 };

/**
 * Keyboard adapter for the engine's command port. Key state is ramped over time so the
 * engine receives progressive pedals and steering instead of binary values.
 */
export class KeyboardDriveCommandSource implements DriveCommandSource {
  private readonly pressed = new Set<DriveAxis>();
  private readonly onAction: (action: DriveAction) => void;
  private target: Window | null = null;
  private throttle = 0;
  private brake = 0;
  private steering = 0;
  private gear: GearSelector = 'drive';

  constructor(onAction: (action: DriveAction) => void) {
    this.onAction = onAction;
  }

  attach(target: Window): void {
    this.target = target;
    target.addEventListener('keydown', this.handleKeyDown);
    target.addEventListener('keyup', this.handleKeyUp);
    target.addEventListener('blur', this.handleBlur);
  }

  detach(): void {
    if (this.target === null) {
      return;
    }
    this.target.removeEventListener('keydown', this.handleKeyDown);
    this.target.removeEventListener('keyup', this.handleKeyUp);
    this.target.removeEventListener('blur', this.handleBlur);
    this.target = null;
  }

  /** Ramps the commands towards the pressed keys; call once per rendered frame. */
  update(elapsedSeconds: number): void {
    const steeringTarget =
      (this.pressed.has('steerRight') ? 1 : 0) - (this.pressed.has('steerLeft') ? 1 : 0);
    this.throttle = approachWithRates(
      this.throttle,
      this.pressed.has('throttle') ? 1 : 0,
      THROTTLE_RATES,
      elapsedSeconds,
    );
    this.brake = approachWithRates(
      this.brake,
      this.pressed.has('brake') ? 1 : 0,
      BRAKE_RATES,
      elapsedSeconds,
    );
    this.steering = approachWithRates(
      this.steering,
      steeringTarget,
      STEERING_RATES,
      elapsedSeconds,
    );
  }

  read(): DriveCommands {
    return { throttle: this.throttle, brake: this.brake, steering: this.steering, gear: this.gear };
  }

  get selectedGear(): GearSelector {
    return this.gear;
  }

  toggleGear(): void {
    this.gear = this.gear === 'drive' ? 'reverse' : 'drive';
  }

  /** Releases every key and puts the commands and the selector back to neutral. */
  releaseAll(): void {
    this.pressed.clear();
    this.throttle = 0;
    this.brake = 0;
    this.steering = 0;
    this.gear = 'drive';
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const binding = bindingForKey(event.code);
    if (binding === null) {
      return;
    }
    event.preventDefault();
    if (binding.kind === 'axis') {
      this.pressed.add(binding.axis);
    } else if (!event.repeat) {
      this.onAction(binding.action);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const binding = bindingForKey(event.code);
    if (binding?.kind === 'axis') {
      this.pressed.delete(binding.axis);
    }
  };

  private readonly handleBlur = (): void => {
    this.pressed.clear();
  };
}
