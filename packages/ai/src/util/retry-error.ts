import { AISDKError } from '@ai-sdk/provider';

const name = 'AI_RetryError';
const marker = `vercel.ai.error.${name}`;
const symbol = Symbol.for(marker);

/**
 * Represents the reason why a retry operation failed.
 *
 * - `maxRetriesExceeded`: The maximum number of retry attempts was reached
 * - `errorNotRetryable`: The error that occurred is not retryable (e.g., validation error)
 * - `abort`: The retry operation was aborted by the user or system
 */
export type RetryErrorReason =
  | 'maxRetriesExceeded'
  | 'errorNotRetryable'
  | 'abort';

/**
 * Error thrown when a retry operation fails after exhausting all retry attempts
 * or encountering a non-retryable error.
 *
 * This error provides detailed information about the retry failure, including
 * the reason for failure, all errors encountered during retry attempts, and
 * the most recent error for easier debugging.
 *
 * @example
 * ```typescript
 * try {
 *   await retryWithExponentialBackoff(operation);
 * } catch (error) {
 *   if (RetryError.isInstance(error)) {
 *     console.log(`Retry failed: ${error.reason}`);
 *     console.log(`Attempts made: ${error.errors.length}`);
 *     console.log(`Last error:`, error.lastError);
 *   }
 * }
 * ```
 */
export class RetryError extends AISDKError {
  private readonly [symbol] = true; // used in isInstance

  /**
   * The reason why the retry operation failed.
   */
  readonly reason: RetryErrorReason;

  /**
   * The most recent error that occurred. Separated for easier debugging via logs.
   */
  readonly lastError: unknown;

  /**
   * An array of all errors encountered during the retry attempts.
   * Useful for analyzing patterns or determining if errors are transient.
   */
  readonly errors: Array<unknown>;

  /**
   * Creates a new RetryError instance.
   *
   * @param message - A human-readable error message describing the retry failure.
   * @param reason - The reason why the retry operation failed.
   * @param errors - An array of all errors encountered during retry attempts.
   */
  constructor({
    message,
    reason,
    errors,
  }: {
    message: string;
    reason: RetryErrorReason;
    errors: Array<unknown>;
  }) {
    super({ name, message });

    this.reason = reason;
    this.errors = errors;

    // separate our last error to make debugging via log easier:
    this.lastError = errors[errors.length - 1];
  }

  /**
   * Type guard to check if an error is an instance of RetryError.
   *
   * This method uses a symbol-based marker for reliable instance checking
   * across different module boundaries and bundler configurations.
   *
   * @param error - The error to check.
   * @returns True if the error is a RetryError instance, false otherwise.
   *
   * @example
   * ```typescript
   * try {
   *   await operation();
   * } catch (error) {
   *   if (RetryError.isInstance(error)) {
   *     // Handle retry-specific error
   *   }
   * }
   * ```
   */
  static isInstance(error: unknown): error is RetryError {
    return AISDKError.hasMarker(error, marker);
  }
}
