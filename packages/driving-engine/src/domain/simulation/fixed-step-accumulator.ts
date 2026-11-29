import { assertFinite, assertPositive } from '../numeric';

export interface FixedStepConfig {
  /** Duration of one simulation step, in seconds. */
  readonly fixedStepSeconds: number;
  /** Longest frame duration taken into account; longer frames are truncated. */
  readonly maxFrameSeconds: number;
  /** Most simulation steps run for one frame; excess time is dropped, not caught up. */
  readonly maxStepsPerFrame: number;
}

/**
 * Converts variable frame durations into a whole number of fixed simulation steps and
 * an interpolation factor for rendering. It never keeps more than one step of leftover
 * time, so a slow or hidden frame cannot trigger a catch-up spiral.
 */
export class FixedStepAccumulator {
  private readonly config: FixedStepConfig;
  private accumulatedSeconds = 0;
  private paused = false;
  private dropped = 0;

  constructor(config: FixedStepConfig) {
    assertPositive('fixedStepSeconds', config.fixedStepSeconds);
    assertPositive('maxFrameSeconds', config.maxFrameSeconds);
    assertPositive('maxStepsPerFrame', config.maxStepsPerFrame);
    if (!Number.isInteger(config.maxStepsPerFrame)) {
      throw new RangeError('maxStepsPerFrame must be an integer');
    }
    this.config = config;
  }

  get fixedStepSeconds(): number {
    return this.config.fixedStepSeconds;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** Number of frames whose excess time was discarded because of the step limit. */
  get droppedFrames(): number {
    return this.dropped;
  }

  /** Leftover time as a fraction of one step, in [0, 1). */
  get alpha(): number {
    return this.accumulatedSeconds / this.config.fixedStepSeconds;
  }

  /** Adds a frame duration and returns how many fixed steps must be simulated. */
  advance(frameSeconds: number): number {
    assertFinite('frameSeconds', frameSeconds);
    if (frameSeconds < 0) {
      throw new RangeError('frameSeconds must not be negative');
    }
    if (this.paused) {
      return 0;
    }

    const { fixedStepSeconds, maxFrameSeconds, maxStepsPerFrame } = this.config;
    this.accumulatedSeconds += Math.min(frameSeconds, maxFrameSeconds);

    // The small tolerance absorbs floating point drift when a frame is an exact multiple.
    const available = Math.floor(this.accumulatedSeconds / fixedStepSeconds + 1e-9);
    if (available > maxStepsPerFrame) {
      this.accumulatedSeconds = 0;
      this.dropped += 1;
      return maxStepsPerFrame;
    }
    this.accumulatedSeconds = Math.max(0, this.accumulatedSeconds - available * fixedStepSeconds);
    return available;
  }

  pause(): void {
    this.paused = true;
  }

  /** Resumes without any catch-up: the leftover time is discarded. */
  resume(): void {
    this.paused = false;
    this.accumulatedSeconds = 0;
  }

  reset(): void {
    this.accumulatedSeconds = 0;
    this.dropped = 0;
  }
}
