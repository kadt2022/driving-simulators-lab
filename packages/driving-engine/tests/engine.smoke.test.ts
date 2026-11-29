import { describe, expect, it } from 'vitest';
import { ENGINE_PACKAGE_NAME } from '../src/index';

describe('driving engine entry point', () => {
  it('exposes its package name', () => {
    expect(ENGINE_PACKAGE_NAME).toBe('@yamba/driving-engine');
  });

  it('loads without a browser environment', () => {
    const scope = globalThis as { window?: unknown; document?: unknown };
    expect(scope.window).toBeUndefined();
    expect(scope.document).toBeUndefined();
  });
});
