import {
  FixedStepAccumulator,
  type FixedStepConfig,
} from '../../domain/simulation/fixed-step-accumulator';
import { sanitizeCommands } from '../../domain/vehicle/drive-commands';
import { stepVehicle } from '../../domain/vehicle/vehicle-dynamics';
import { assertValidVehicleSpec, type VehicleSpec } from '../../domain/vehicle/vehicle-spec';
import { interpolateVehicleState, type VehicleState } from '../../domain/vehicle/vehicle-state';
import type { DriveCommandSource } from '../ports/drive-command-source';

export interface DrivingSessionOptions {
  readonly spec: VehicleSpec;
  readonly initialState: VehicleState;
  readonly commandSource: DriveCommandSource;
  readonly timing: FixedStepConfig;
}

/** Immutable view of the session after an update, for rendering, audio and the dashboard. */
export interface DrivingSnapshot {
  /** State at the last fixed step. This is the value the dashboard must display. */
  readonly current: VehicleState;
  /** Current state interpolated for the exact render instant. */
  readonly rendered: VehicleState;
  readonly stepCount: number;
  readonly isPaused: boolean;
}

/**
 * Orchestrates the simulation: turns frame durations into fixed steps, samples the
 * command source at each step and advances the vehicle. Knows nothing about rendering.
 */
export class DrivingSession {
  private readonly options: DrivingSessionOptions;
  private readonly accumulator: FixedStepAccumulator;
  private previousState: VehicleState;
  private currentState: VehicleState;
  private steps = 0;

  constructor(options: DrivingSessionOptions) {
    assertValidVehicleSpec(options.spec);
    this.options = options;
    this.accumulator = new FixedStepAccumulator(options.timing);
    this.previousState = options.initialState;
    this.currentState = options.initialState;
  }

  /** Advances the simulation by a frame duration and returns the resulting snapshot. */
  update(frameSeconds: number): DrivingSnapshot {
    const stepsToRun = this.accumulator.advance(frameSeconds);
    for (let index = 0; index < stepsToRun; index += 1) {
      const commands = sanitizeCommands(this.options.commandSource.read());
      this.previousState = this.currentState;
      this.currentState = stepVehicle(
        this.options.spec,
        this.currentState,
        commands,
        this.accumulator.fixedStepSeconds,
      );
      this.steps += 1;
    }
    return this.snapshot();
  }

  snapshot(): DrivingSnapshot {
    return Object.freeze({
      current: this.currentState,
      rendered: interpolateVehicleState(
        this.previousState,
        this.currentState,
        this.accumulator.alpha,
      ),
      stepCount: this.steps,
      isPaused: this.accumulator.isPaused,
    });
  }

  pause(): void {
    this.accumulator.pause();
  }

  resume(): void {
    this.accumulator.resume();
  }

  /** Puts the vehicle back to its initial state and clears the time accumulator. */
  reset(): DrivingSnapshot {
    this.previousState = this.options.initialState;
    this.currentState = this.options.initialState;
    this.accumulator.reset();
    this.steps = 0;
    return this.snapshot();
  }
}
