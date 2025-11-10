/**
 * Normalizes a value to always return an array.
 *
 * This utility function converts single values, arrays, or undefined into
 * a consistent array format. It's useful for handling flexible API parameters
 * that accept either a single value or multiple values.
 *
 * @param value - A single value, array of values, or undefined
 * @returns An array containing the value(s). Returns:
 *          - Empty array if value is undefined
 *          - The original array if value is already an array
 *          - A single-element array containing the value otherwise
 *
 * @example
 * asArray('hello'); // Returns: ['hello']
 * asArray(['a', 'b']); // Returns: ['a', 'b']
 * asArray(undefined); // Returns: []
 * asArray(42); // Returns: [42]
 */
export function asArray<T>(value: T | T[] | undefined): T[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
