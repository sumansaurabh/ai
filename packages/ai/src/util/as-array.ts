/**
 * Normalizes a value to always be an array.
 *
 * This utility function handles three cases:
 * - undefined: Returns an empty array
 * - Array: Returns the array as-is
 * - Single value: Wraps the value in an array
 *
 * Useful for API parameters that accept either a single item or an array,
 * allowing uniform processing downstream without type checking.
 *
 * @template T - The type of the value(s).
 * @param value - The value to normalize. Can be a single value, an array, or undefined.
 * @returns An array containing the value(s). Empty array if undefined.
 *
 * @example
 * ```typescript
 * asArray(undefined); // []
 * asArray('hello'); // ['hello']
 * asArray(['a', 'b']); // ['a', 'b']
 *
 * // Useful for processing optional array parameters
 * function processTools(tools: Tool | Tool[] | undefined) {
 *   const toolArray = asArray(tools);
 *   toolArray.forEach(tool => {
 *     // Process each tool uniformly
 *   });
 * }
 * ```
 */
export function asArray<T>(value: T | T[] | undefined): T[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
