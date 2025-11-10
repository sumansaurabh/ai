import { APICallError } from '@ai-sdk/provider';
import { isAbortError } from './is-abort-error';

const FETCH_FAILED_ERROR_MESSAGES = ['fetch failed', 'failed to fetch'];

/**
 * Handles errors that occur during fetch API calls to external providers.
 *
 * This function processes fetch errors and converts them into more informative
 * error types. It specifically handles abort errors and network connection failures,
 * unwrapping the original error cause for easier debugging.
 *
 * @param error - The error object caught during the fetch operation
 * @param url - The URL that was being fetched when the error occurred
 * @param requestBodyValues - The request body that was sent (used for error context)
 * @returns The original abort error, a wrapped APICallError with connection details,
 *          or the original error if it doesn't match known error patterns
 *
 * @example
 * try {
 *   const response = await fetch(url, options);
 * } catch (error) {
 *   throw handleFetchError({ error, url, requestBodyValues });
 * }
 */
export function handleFetchError({
  error,
  url,
  requestBodyValues,
}: {
  error: unknown;
  url: string;
  requestBodyValues: unknown;
}) {
  if (isAbortError(error)) {
    return error;
  }

  // unwrap original error when fetch failed (for easier debugging):
  if (
    error instanceof TypeError &&
    FETCH_FAILED_ERROR_MESSAGES.includes(error.message.toLowerCase())
  ) {
    const cause = (error as any).cause;

    if (cause != null) {
      // Failed to connect to server:
      return new APICallError({
        message: `Cannot connect to API: ${cause.message}`,
        cause,
        url,
        requestBodyValues,
        isRetryable: true, // retry when network error
      });
    }
  }

  return error;
}
