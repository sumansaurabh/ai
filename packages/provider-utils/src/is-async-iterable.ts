/**
 * Type guard to check if an object implements the AsyncIterable interface.
 *
 * This function determines if an object can be used with async iteration
 * (for await...of loops) by checking for the presence of an async iterator.
 *
 * @param obj - The object to check for async iterability
 * @returns True if the object has an async iterator method, false otherwise
 *
 * @example
 * async function* generateNumbers() {
 *   yield 1;
 *   yield 2;
 * }
 *
 * const generator = generateNumbers();
 * if (isAsyncIterable(generator)) {
 *   for await (const num of generator) {
 *     console.log(num);
 *   }
 * }
 */
export function isAsyncIterable<T = any>(obj: any): obj is AsyncIterable<T> {
  return obj != null && typeof obj[Symbol.asyncIterator] === 'function';
}
