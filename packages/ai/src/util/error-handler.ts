/**
 * A function type for handling errors that occur during asynchronous operations.
 *
 * Error handlers are typically used in streaming operations and background tasks
 * to process errors without throwing them, allowing graceful error handling
 * and logging.
 *
 * @param error - The error that occurred. Can be any type as JavaScript allows
 *                throwing any value, though it's typically an Error object.
 *
 * @example
 * ```typescript
 * const errorHandler: ErrorHandler = (error) => {
 *   console.error('An error occurred:', error);
 * };
 * ```
 */
export type ErrorHandler = (error: unknown) => void;
