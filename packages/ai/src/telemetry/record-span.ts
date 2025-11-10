import { Attributes, Span, Tracer, SpanStatusCode } from '@opentelemetry/api';

/**
 * Records an operation within an OpenTelemetry span for observability.
 *
 * This function creates a new active span, executes the provided function
 * within the span context, and handles proper span lifecycle management:
 * - Sets span attributes for filtering and analysis
 * - Records errors with full stack traces
 * - Ensures spans are properly ended even if errors occur
 * - Supports both automatic and manual span ending
 *
 * Spans are nested based on the active context, allowing you to build
 * a hierarchical trace of operations (e.g., a generate-text span containing
 * multiple tool-call spans).
 *
 * @template T - The return type of the function being recorded.
 * @param name - The name of the span (e.g., "ai.generateText", "ai.toolCall").
 * @param tracer - The OpenTelemetry tracer to use for creating the span.
 * @param attributes - Span attributes for filtering and analysis. Can be a promise
 *                     for attributes that need to be computed asynchronously.
 * @param fn - The async function to execute within the span context.
 *             Receives the span as a parameter for manual updates.
 * @param endWhenDone - Whether to automatically end the span when the function completes.
 *                      Set to false for streaming operations where the span should
 *                      remain open. Defaults to true.
 * @returns A promise resolving to the result of the function.
 * @throws Rethrows any error from the function after recording it on the span.
 *
 * @example
 * ```typescript
 * const result = await recordSpan({
 *   name: 'ai.generateText',
 *   tracer,
 *   attributes: {
 *     'ai.model.id': 'gpt-4',
 *     'ai.prompt.messages.count': 3
 *   },
 *   fn: async (span) => {
 *     const response = await model.doGenerate(...);
 *     span.setAttribute('ai.response.finishReason', response.finishReason);
 *     return response;
 *   }
 * });
 * ```
 */
export async function recordSpan<T>({
  name,
  tracer,
  attributes,
  fn,
  endWhenDone = true,
}: {
  name: string;
  tracer: Tracer;
  attributes: Attributes | PromiseLike<Attributes>;
  fn: (span: Span) => Promise<T>;
  endWhenDone?: boolean;
}) {
  return tracer.startActiveSpan(
    name,
    { attributes: await attributes },
    async span => {
      try {
        const result = await fn(span);

        if (endWhenDone) {
          span.end();
        }

        return result;
      } catch (error) {
        try {
          recordErrorOnSpan(span, error);
        } finally {
          // always stop the span when there is an error:
          span.end();
        }

        throw error;
      }
    },
  );
}

/**
 * Records an error on an OpenTelemetry span with appropriate detail.
 *
 * This function handles error recording in a type-safe way:
 * - For Error instances: Records a detailed exception event with name, message,
 *   and stack trace, then sets the span status to ERROR with the message
 * - For non-Error values: Sets the span status to ERROR without details
 *
 * Recording errors on spans enables:
 * - Error tracking and alerting in observability platforms
 * - Correlation of errors with specific operations and parameters
 * - Analysis of error patterns and failure rates
 *
 * @param span - The OpenTelemetry span to record the error on.
 * @param error - The error to record. Can be any type, but Error instances
 *                receive more detailed recording.
 *
 * @example
 * ```typescript
 * try {
 *   await riskyOperation();
 * } catch (error) {
 *   recordErrorOnSpan(span, error);
 *   throw error; // Re-throw after recording
 * }
 * ```
 */
export function recordErrorOnSpan(span: Span, error: unknown) {
  if (error instanceof Error) {
    span.recordException({
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error.message,
    });
  } else {
    span.setStatus({ code: SpanStatusCode.ERROR });
  }
}
