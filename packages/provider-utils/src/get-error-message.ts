/**
 * Extracts a human-readable error message from various error types.
 *
 * This utility safely handles different error formats and types, ensuring
 * a string message is always returned for logging or display purposes.
 *
 * @param error - An error of any type (Error object, string, undefined, or other)
 * @returns A string representation of the error message. Returns:
 *          - 'unknown error' if error is null or undefined
 *          - The string itself if error is a string
 *          - error.message if error is an Error instance
 *          - JSON stringified version for other types
 *
 * @example
 * getErrorMessage(new Error('Failed')); // Returns: 'Failed'
 * getErrorMessage('Something went wrong'); // Returns: 'Something went wrong'
 * getErrorMessage(undefined); // Returns: 'unknown error'
 * getErrorMessage({ code: 500 }); // Returns: '{"code":500}'
 */
export function getErrorMessage(error: unknown | undefined) {
  if (error == null) {
    return 'unknown error';
  }

  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return JSON.stringify(error);
}
