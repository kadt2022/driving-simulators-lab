import { describe, expect, it } from 'vitest';
import { approach, approachWithRates } from '../src/input/command-smoothing';
import { bindingForKey } from '../src/input/key-bindings';
import { formatSpeedKilometersPerHour } from '../src/ui/speed-format';

describe('speed display', () => {
  it('converts the engine speed in m/s to whole km/h', () => {
    expect(formatSpeedKilometersPerHour(0)).toBe('0');
    expect(formatSpeedKilometersPerHour(10)).toBe('36');
    expect(formatSpeedKilometersPerHour(100 / 3.6)).toBe('100');
  });

  it('shows the magnitude when reversing', () => {
    expect(formatSpeedKilometersPerHour(-5)).toBe('18');
  });
});

describe('key bindings', () => {
  it('binds driving axes by physical key', () => {
    expect(bindingForKey('ArrowUp')).toEqual({ kind: 'axis', axis: 'throttle' });
    expect(bindingForKey('KeyW')).toEqual({ kind: 'axis', axis: 'throttle' });
    expect(bindingForKey('ArrowDown')).toEqual({ kind: 'axis', axis: 'brake' });
    expect(bindingForKey('ArrowLeft')).toEqual({ kind: 'axis', axis: 'steerLeft' });
    expect(bindingForKey('KeyD')).toEqual({ kind: 'axis', axis: 'steerRight' });
  });

  it('binds the one-shot actions', () => {
    expect(bindingForKey('KeyC')).toEqual({ kind: 'action', action: 'toggleCamera' });
    expect(bindingForKey('KeyR')).toEqual({ kind: 'action', action: 'reset' });
    expect(bindingForKey('KeyE')).toEqual({ kind: 'action', action: 'toggleReverse' });
  });

  it('ignores unbound keys, including inherited object properties', () => {
    expect(bindingForKey('KeyQ')).toBeNull();
    expect(bindingForKey('toString')).toBeNull();
  });
});

describe('command smoothing', () => {
  it('moves towards the target at a limited rate and never overshoots', () => {
    expect(approach(0, 1, 2, 0.25)).toBeCloseTo(0.5);
    expect(approach(0.9, 1, 2, 0.25)).toBe(1);
    expect(approach(0.2, 0, 1, 0.5)).toBe(0);
    expect(approach(1, 0, 2, 0.25)).toBeCloseTo(0.5);
  });

  it('uses the rise rate away from rest and the fall rate towards it', () => {
    const rates = { rise: 1, fall: 4 };
    expect(approachWithRates(0, 1, rates, 0.5)).toBeCloseTo(0.5);
    expect(approachWithRates(1, 0, rates, 0.1)).toBeCloseTo(0.6);
    expect(approachWithRates(-0.2, -1, rates, 0.1)).toBeCloseTo(-0.3);
    expect(approachWithRates(0.5, -0.5, rates, 0.1)).toBeCloseTo(0.1);
  });
});
