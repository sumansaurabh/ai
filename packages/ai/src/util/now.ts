/**
 * Returns a high-resolution timestamp in milliseconds.
 *
 * This function provides a cross-environment way to get accurate timestamps
 * for performance measurements. It uses `performance.now()` when available
 * (which provides sub-millisecond precision and is monotonic), and falls back
 * to `Date.now()` in environments where the Performance API is not available.
 *
 * The timestamp represents the number of milliseconds elapsed since a reference
 * point (time origin for performance.now(), or Unix epoch for Date.now()).
 *
 * @returns The current timestamp in milliseconds.
 *
 * @example
 * ```typescript
 * const start = now();
 * await someOperation();
 * const duration = now() - start;
 * console.log(`Operation took ${duration}ms`);
 * ```
 */
export function now(): number {
  return globalThis?.performance?.now() ?? Date.now();
}
