import { Tracer, trace } from '@opentelemetry/api';
import { noopTracer } from './noop-tracer';

/**
 * Gets an OpenTelemetry tracer for recording spans and metrics.
 *
 * This function provides a flexible way to obtain a tracer instance:
 * - When telemetry is disabled, returns a no-op tracer that has zero overhead
 * - When a custom tracer is provided, uses that tracer
 * - Otherwise, gets the default tracer from the global OpenTelemetry API
 *
 * The tracer is used throughout the AI SDK to record operations like
 * model calls, tool executions, and streaming operations, enabling
 * observability and monitoring of AI applications.
 *
 * @param isEnabled - Whether telemetry is enabled. Defaults to false.
 *                    When false, returns a no-op tracer.
 * @param tracer - Optional custom tracer instance to use instead of the default.
 * @returns A Tracer instance for recording spans. Returns noopTracer if disabled.
 *
 * @example
 * ```typescript
 * // Get default tracer with telemetry enabled
 * const tracer = getTracer({ isEnabled: true });
 *
 * // Use custom tracer
 * const customTracer = trace.getTracer('my-app');
 * const tracer = getTracer({ isEnabled: true, tracer: customTracer });
 *
 * // Telemetry disabled (no overhead)
 * const noopTracer = getTracer({ isEnabled: false });
 * ```
 */
export function getTracer({
  isEnabled = false,
  tracer,
}: {
  isEnabled?: boolean;
  tracer?: Tracer;
} = {}): Tracer {
  if (!isEnabled) {
    return noopTracer;
  }

  if (tracer) {
    return tracer;
  }

  return trace.getTracer('ai');
}
