/**
 * Moves a value towards a target at a limited rate. Keyboards are binary, so pedals
 * and steering are ramped to give progressive commands to the engine.
 */
export function approach(
  current: number,
  target: number,
  ratePerSecond: number,
  elapsedSeconds: number,
): number {
  const maxChange = ratePerSecond * elapsedSeconds;
  const difference = target - current;
  if (Math.abs(difference) <= maxChange) {
    return target;
  }
  return current + Math.sign(difference) * maxChange;
}

export interface RampRates {
  readonly rise: number;
  readonly fall: number;
}

/** Uses the rise rate when moving away from rest and the fall rate when returning to it. */
export function approachWithRates(
  current: number,
  target: number,
  rates: RampRates,
  elapsedSeconds: number,
): number {
  const movingAway = Math.abs(target) > Math.abs(current);
  return approach(current, target, movingAway ? rates.rise : rates.fall, elapsedSeconds);
}
