import { describe, expect, it } from 'vitest';
import type { DriveAction } from '../src/input/key-bindings';
import { KeyboardDriveCommandSource } from '../src/input/keyboard-command-source';

type Listener = (event: never) => void;

/** Minimal stand-in for the browser window: registers and fires keyboard listeners. */
class FakeWindow {
  private readonly listeners = new Map<string, Set<Listener>>();

  addEventListener(type: string, listener: Listener): void {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener);
  }

  count(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  fire(type: string, event: object): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event as never);
    }
  }
}

function setup() {
  const actions: DriveAction[] = [];
  const source = new KeyboardDriveCommandSource((action) => actions.push(action));
  const fake = new FakeWindow();
  source.attach(fake as unknown as Window);
  const key = (type: 'keydown' | 'keyup', code: string, repeat = false) => {
    let prevented = false;
    fake.fire(type, { code, repeat, preventDefault: () => (prevented = true) });
    return prevented;
  };
  return { source, fake, actions, key };
}

describe('KeyboardDriveCommandSource', () => {
  it('starts neutral in drive', () => {
    const { source } = setup();
    expect(source.read()).toEqual({ throttle: 0, brake: 0, steering: 0, gear: 'drive' });
  });

  it('ramps the throttle up while the key is held and back down when released', () => {
    const { source, key } = setup();
    key('keydown', 'ArrowUp');
    source.update(0.2);
    expect(source.read().throttle).toBeCloseTo(0.5);
    source.update(1);
    expect(source.read().throttle).toBe(1);
    key('keyup', 'ArrowUp');
    source.update(0.1);
    expect(source.read().throttle).toBeCloseTo(0.5);
    source.update(1);
    expect(source.read().throttle).toBe(0);
  });

  it('applies the brake and steers right with positive and left with negative values', () => {
    const { source, key } = setup();
    key('keydown', 'KeyS');
    key('keydown', 'ArrowRight');
    source.update(1);
    expect(source.read().brake).toBe(1);
    expect(source.read().steering).toBe(1);
    key('keyup', 'ArrowRight');
    key('keydown', 'ArrowLeft');
    source.update(2);
    expect(source.read().steering).toBe(-1);
  });

  it('cancels the steering when both directions are held', () => {
    const { source, key } = setup();
    key('keydown', 'ArrowLeft');
    key('keydown', 'ArrowRight');
    source.update(1);
    expect(source.read().steering).toBe(0);
  });

  it('forwards one-shot actions once, ignoring key repeat', () => {
    const { actions, key } = setup();
    key('keydown', 'KeyC');
    key('keydown', 'KeyC', true);
    key('keydown', 'KeyR');
    expect(actions).toEqual(['toggleCamera', 'reset']);
  });

  it('prevents the default behaviour of bound keys only', () => {
    const { key } = setup();
    expect(key('keydown', 'ArrowDown')).toBe(true);
    expect(key('keydown', 'KeyQ')).toBe(false);
  });

  it('toggles the direction selector', () => {
    const { source } = setup();
    source.toggleGear();
    expect(source.selectedGear).toBe('reverse');
    expect(source.read().gear).toBe('reverse');
    source.toggleGear();
    expect(source.selectedGear).toBe('drive');
  });

  it('releases every key and returns to neutral on request', () => {
    const { source, key } = setup();
    key('keydown', 'ArrowUp');
    source.update(1);
    source.toggleGear();
    source.releaseAll();
    source.update(1);
    expect(source.read()).toEqual({ throttle: 0, brake: 0, steering: 0, gear: 'drive' });
  });

  it('forgets pressed keys when the window loses focus', () => {
    const { source, fake, key } = setup();
    key('keydown', 'ArrowUp');
    fake.fire('blur', {});
    source.update(1);
    expect(source.read().throttle).toBe(0);
  });

  it('stops listening once detached', () => {
    const { source, fake, key } = setup();
    expect(fake.count('keydown')).toBe(1);
    source.detach();
    expect(fake.count('keydown')).toBe(0);
    expect(fake.count('keyup')).toBe(0);
    expect(fake.count('blur')).toBe(0);
    key('keydown', 'ArrowUp');
    source.update(1);
    expect(source.read().throttle).toBe(0);
    expect(() => source.detach()).not.toThrow();
  });
});
