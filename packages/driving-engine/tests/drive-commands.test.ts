import { describe, expect, it } from 'vitest';
import { NEUTRAL_COMMANDS, sanitizeCommands, type DriveCommands } from '../src/index';
import { commands } from './fixtures';

describe('sanitizeCommands', () => {
  it('keeps valid commands unchanged', () => {
    const valid = commands({ throttle: 0.4, brake: 0.2, steering: -0.7, gear: 'reverse' });
    expect(sanitizeCommands(valid)).toEqual(valid);
  });

  it('saturates out-of-range values', () => {
    const result = sanitizeCommands(commands({ throttle: 3, brake: -1, steering: -9 }));
    expect(result).toEqual({ throttle: 1, brake: 0, steering: -1, gear: 'drive' });
  });

  it.each(['throttle', 'brake', 'steering'] as const)('rejects a non-finite %s', (field) => {
    expect(() => sanitizeCommands(commands({ [field]: Number.NaN }))).toThrow(RangeError);
    expect(() => sanitizeCommands(commands({ [field]: Number.POSITIVE_INFINITY }))).toThrow(
      RangeError,
    );
  });

  it('rejects an unknown gear selector', () => {
    const invalid = { ...NEUTRAL_COMMANDS, gear: 'park' } as unknown as DriveCommands;
    expect(() => sanitizeCommands(invalid)).toThrow(RangeError);
  });

  it('provides frozen neutral commands', () => {
    expect(Object.isFrozen(NEUTRAL_COMMANDS)).toBe(true);
    expect(NEUTRAL_COMMANDS).toEqual({ throttle: 0, brake: 0, steering: 0, gear: 'drive' });
  });
});
