export type DriveAxis = 'throttle' | 'brake' | 'steerLeft' | 'steerRight';
export type DriveAction = 'toggleReverse' | 'toggleCamera' | 'reset';

export type KeyBinding =
  | { readonly kind: 'axis'; readonly axis: DriveAxis }
  | { readonly kind: 'action'; readonly action: DriveAction };

/**
 * Bindings use the physical key position (KeyboardEvent.code), so WASD on a QWERTY
 * keyboard is also ZQSD on an AZERTY keyboard.
 */
const BINDINGS: Readonly<Record<string, KeyBinding>> = {
  ArrowUp: { kind: 'axis', axis: 'throttle' },
  KeyW: { kind: 'axis', axis: 'throttle' },
  ArrowDown: { kind: 'axis', axis: 'brake' },
  KeyS: { kind: 'axis', axis: 'brake' },
  ArrowLeft: { kind: 'axis', axis: 'steerLeft' },
  KeyA: { kind: 'axis', axis: 'steerLeft' },
  ArrowRight: { kind: 'axis', axis: 'steerRight' },
  KeyD: { kind: 'axis', axis: 'steerRight' },
  KeyE: { kind: 'action', action: 'toggleReverse' },
  KeyC: { kind: 'action', action: 'toggleCamera' },
  KeyR: { kind: 'action', action: 'reset' },
};

export function bindingForKey(code: string): KeyBinding | null {
  return Object.hasOwn(BINDINGS, code) ? (BINDINGS[code] ?? null) : null;
}
