/**
 * Type guard to check if an error represents an aborted operation.
 *
 * This function identifies errors that occur when a request or operation is
 * intentionally cancelled or times out. It handles multiple abort error types
 * across different environments including browser, Node.js, and Next.js.
 *
 * @param error - The error to check
 * @returns True if the error is an abort/timeout error, false otherwise
 *
 * Recognized error types:
 * - AbortError: Standard abort signal error
 * - ResponseAborted: Next.js specific abort error
 * - TimeoutError: Request timeout errors
 *
 * @example
 * try {
 *   await fetch(url, { signal: AbortSignal.timeout(5000) });
 * } catch (error) {
 *   if (isAbortError(error)) {
 *     console.log('Request was cancelled or timed out');
 *   }
 * }
 */
export function isAbortError(error: unknown): error is Error {
  return (
    (error instanceof Error || error instanceof DOMException) &&
    (error.name === 'AbortError' ||
      error.name === 'ResponseAborted' || // Next.js
      error.name === 'TimeoutError')
  );
}
