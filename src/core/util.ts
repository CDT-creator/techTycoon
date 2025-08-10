/**
 * Core utility functions and classes used across the game.  These helpers are
 * deliberately kept generic; they do not depend on any other part of the
 * application.  All functions exported from this module are pure and can be
 * easily unit tested.
 */

/** Clamp a numeric value between two bounds. */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Format a number into a currency string (USD) without decimals. */
export function fmt(n: number): string {
  return '$' + Math.round(n).toLocaleString();
}

/** Lightweight event bus for decoupled communication. */
export class EventBus<Events extends Record<string, any>> {
  private listeners: { [K in keyof Events]?: Array<(payload: Events[K]) => void> } = {};

  /**
   * Subscribe to an event.  Returns an unsubscribe function.
   */
  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void {
    if (!this.listeners[event]) this.listeners[event] = [];
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    this.listeners[event]!.push(handler);
    return () => this.off(event, handler);
  }

  /** Unsubscribe a handler from an event. */
  off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
    const arr = this.listeners[event];
    if (!arr) return;
    const idx = arr.indexOf(handler);
    if (idx >= 0) arr.splice(idx, 1);
  }

  /** Emit an event with an optional payload. */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const arr = this.listeners[event];
    if (!arr) return;
    // Create a copy in case listeners mutate the array during iteration.
    for (const handler of [...arr]) {
      try {
        handler(payload);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(`Error handling event '${String(event)}':`, e);
      }
    }
  }
}