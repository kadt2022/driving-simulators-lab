import { assertFinite, clamp } from '../numeric';

export type GearSelector = 'drive' | 'reverse';

/**
 * Device-independent driving commands, sampled at every simulation step.
 * Adapters (keyboard, gamepad, wheel) are responsible for smoothing and calibration.
 */
export interface DriveCommands {
  /** Accelerator pedal: 0 (released) to 1 (fully pressed). */
  readonly throttle: number;
  /** Service brake: 0 (released) to 1 (fully pressed). */
  readonly brake: number;
  /** Steering: -1 (full left), 0 (neutral), +1 (full right). */
  readonly steering: number;
  /** Direction selector; the gearbox itself is out of scope. */
  readonly gear: GearSelector;
}

export const NEUTRAL_COMMANDS: DriveCommands = Object.freeze({
  throttle: 0,
  brake: 0,
  steering: 0,
  gear: 'drive',
});

/**
 * Validates commands at the boundary: non-finite values and unknown selectors are
 * rejected, out-of-range values are saturated.
 */
export function sanitizeCommands(commands: DriveCommands): DriveCommands {
  assertFinite('throttle', commands.throttle);
  assertFinite('brake', commands.brake);
  assertFinite('steering', commands.steering);
  if (commands.gear !== 'drive' && commands.gear !== 'reverse') {
    throw new RangeError('gear must be "drive" or "reverse"');
  }
  return {
    throttle: clamp(commands.throttle, 0, 1),
    brake: clamp(commands.brake, 0, 1),
    steering: clamp(commands.steering, -1, 1),
    gear: commands.gear,
  };
}
