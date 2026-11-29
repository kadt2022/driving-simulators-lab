import { describe, expect, it } from 'vitest';
import { DrivingSession, createStandingState, type DriveCommands } from '../src/index';
import { TEST_SPEC, TEST_TIMING, commands, constantSource } from './fixtures';

function createSession(input: DriveCommands) {
  const source = constantSource(input);
  const session = new DrivingSession({
    spec: TEST_SPEC,
    initialState: createStandingState(),
    commandSource: source,
    timing: TEST_TIMING,
  });
  return { session, source };
}

function drive(input: DriveCommands, framesPerSecond: number, seconds: number) {
  const { session } = createSession(input);
  let snapshot = session.snapshot();
  for (let frame = 0; frame < Math.round(framesPerSecond * seconds); frame += 1) {
    snapshot = session.update(1 / framesPerSecond);
  }
  return snapshot;
}

describe('DrivingSession', () => {
  it('starts at the initial state', () => {
    const { session } = createSession(commands());
    expect(session.snapshot().current).toEqual(createStandingState());
    expect(session.snapshot().stepCount).toBe(0);
  });

  it('samples the command source once per simulation step', () => {
    const { session, source } = createSession(commands({ throttle: 1 }));
    const snapshot = session.update(5 / 60);
    expect(snapshot.stepCount).toBe(5);
    expect(source.reads).toBe(5);
  });

  it.each([30, 144, 240])('stays consistent at %d frames per second', (rate) => {
    const input = commands({ throttle: 0.8, steering: -0.3 });
    const reference = drive(input, 60, 8).current;
    const other = drive(input, rate, 8).current;
    expect(Math.abs(other.positionXMeters - reference.positionXMeters)).toBeLessThan(0.5);
    expect(Math.abs(other.positionYMeters - reference.positionYMeters)).toBeLessThan(0.1);
    expect(Math.abs(other.speedMetersPerSecond - reference.speedMetersPerSecond)).toBeLessThan(0.1);
  });

  it('exposes the speed of the last simulation step as the displayed value', () => {
    const { session } = createSession(commands({ throttle: 1 }));
    const snapshot = session.update(0.1);
    expect(snapshot.current.speedMetersPerSecond).toBeCloseTo(4 * 0.1, 1);
    expect(snapshot.current.speedMetersPerSecond).toBeGreaterThan(0);
  });

  it('interpolates the rendered state between the last two steps', () => {
    const { session } = createSession(commands({ throttle: 1 }));
    session.update(1);
    const snapshot = session.update(1.5 / 60);
    expect(snapshot.rendered.positionXMeters).toBeLessThan(snapshot.current.positionXMeters);
    expect(snapshot.rendered.positionXMeters).toBeGreaterThan(0);
  });

  it('saturates out-of-range commands', () => {
    const clamped = drive(commands({ throttle: 7 }), 60, 3).current;
    const full = drive(commands({ throttle: 1 }), 60, 3).current;
    expect(clamped).toEqual(full);
  });

  it('rejects invalid commands from the source', () => {
    const { session } = createSession(commands({ throttle: Number.NaN }));
    expect(() => session.update(1 / 60)).toThrow(RangeError);
  });

  it('does not advance while paused and does not catch up after resuming', () => {
    const { session } = createSession(commands({ throttle: 1 }));
    session.update(0.5);
    const frozen = session.snapshot();
    session.pause();
    const whilePaused = session.update(5);
    expect(whilePaused.current).toEqual(frozen.current);
    expect(whilePaused.isPaused).toBe(true);
    session.resume();
    expect(session.update(1 / 60).stepCount).toBe(frozen.stepCount + 1);
  });

  it('resets the vehicle and the step counter', () => {
    const { session } = createSession(commands({ throttle: 1, steering: 1 }));
    session.update(2);
    const snapshot = session.reset();
    expect(snapshot.current).toEqual(createStandingState());
    expect(snapshot.rendered).toEqual(createStandingState());
    expect(snapshot.stepCount).toBe(0);
  });

  it('returns frozen snapshots', () => {
    const { session } = createSession(commands());
    expect(Object.isFrozen(session.update(1 / 60))).toBe(true);
  });

  it('rejects an invalid vehicle specification', () => {
    expect(
      () =>
        new DrivingSession({
          spec: { ...TEST_SPEC, wheelbaseMeters: 0 },
          initialState: createStandingState(),
          commandSource: constantSource(commands()),
          timing: TEST_TIMING,
        }),
    ).toThrow(RangeError);
  });
});
