import { describe, expect, it } from 'vitest';
import { FixedStepAccumulator } from '../src/index';
import { TEST_TIMING } from './fixtures';

const STEP = TEST_TIMING.fixedStepSeconds;

function totalSteps(framesPerSecond: number, seconds: number): number {
  const accumulator = new FixedStepAccumulator(TEST_TIMING);
  let steps = 0;
  for (let frame = 0; frame < Math.round(framesPerSecond * seconds); frame += 1) {
    steps += accumulator.advance(1 / framesPerSecond);
  }
  return steps;
}

describe('FixedStepAccumulator', () => {
  it('runs one step per frame at the simulation rate', () => {
    const accumulator = new FixedStepAccumulator(TEST_TIMING);
    expect([
      accumulator.advance(STEP),
      accumulator.advance(STEP),
      accumulator.advance(STEP),
    ]).toEqual([1, 1, 1]);
  });

  it('spreads steps over frames faster than the simulation rate', () => {
    const accumulator = new FixedStepAccumulator(TEST_TIMING);
    const steps = [1, 2, 3, 4].map(() => accumulator.advance(STEP / 2));
    expect(steps).toEqual([0, 1, 0, 1]);
  });

  it.each([30, 60, 144, 240])('simulates the same duration at %d frames per second', (rate) => {
    expect(Math.abs(totalSteps(rate, 10) - 600)).toBeLessThanOrEqual(1);
  });

  it('exposes an interpolation factor within [0, 1)', () => {
    const accumulator = new FixedStepAccumulator(TEST_TIMING);
    accumulator.advance(STEP * 1.5);
    expect(accumulator.alpha).toBeCloseTo(0.5, 6);
    expect(accumulator.alpha).toBeGreaterThanOrEqual(0);
    expect(accumulator.alpha).toBeLessThan(1);
  });

  it('truncates very long frames', () => {
    const accumulator = new FixedStepAccumulator({ ...TEST_TIMING, maxStepsPerFrame: 100 });
    expect(accumulator.advance(10)).toBe(15);
  });

  it('limits catch-up steps and drops the excess time', () => {
    const accumulator = new FixedStepAccumulator({ ...TEST_TIMING, maxStepsPerFrame: 5 });
    expect(accumulator.advance(0.25)).toBe(5);
    expect(accumulator.droppedFrames).toBe(1);
    expect(accumulator.alpha).toBe(0);
    expect(accumulator.advance(STEP)).toBe(1);
  });

  it('produces no step while paused and no catch-up burst after resuming', () => {
    const accumulator = new FixedStepAccumulator(TEST_TIMING);
    accumulator.advance(STEP * 0.5);
    accumulator.pause();
    expect(accumulator.isPaused).toBe(true);
    expect(accumulator.advance(5)).toBe(0);
    accumulator.resume();
    expect(accumulator.isPaused).toBe(false);
    expect(accumulator.advance(STEP)).toBe(1);
  });

  it('clears leftover time and counters on reset', () => {
    const accumulator = new FixedStepAccumulator({ ...TEST_TIMING, maxStepsPerFrame: 1 });
    accumulator.advance(0.25);
    accumulator.reset();
    expect(accumulator.droppedFrames).toBe(0);
    expect(accumulator.alpha).toBe(0);
  });

  it('rejects invalid frame durations', () => {
    const accumulator = new FixedStepAccumulator(TEST_TIMING);
    expect(() => accumulator.advance(-0.01)).toThrow(RangeError);
    expect(() => accumulator.advance(Number.NaN)).toThrow(RangeError);
  });

  it('rejects invalid configurations', () => {
    expect(() => new FixedStepAccumulator({ ...TEST_TIMING, fixedStepSeconds: 0 })).toThrow(
      RangeError,
    );
    expect(() => new FixedStepAccumulator({ ...TEST_TIMING, maxFrameSeconds: -1 })).toThrow(
      RangeError,
    );
    expect(() => new FixedStepAccumulator({ ...TEST_TIMING, maxStepsPerFrame: 2.5 })).toThrow(
      RangeError,
    );
  });
});
