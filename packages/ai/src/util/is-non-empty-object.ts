/**
 * Type guard that checks if a value is a non-empty object.
 *
 * This function verifies that the provided value is:
 * 1. Not null or undefined
 * 2. An object with at least one enumerable property
 *
 * Useful for validating configuration objects, parameters, and data structures
 * before processing them.
 *
 * @param object - The value to check. Can be an object, null, or undefined.
 * @returns True if the value is a non-empty object, false otherwise.
 *
 * @example
 * ```typescript
 * isNonEmptyObject({ key: 'value' }); // true
 * isNonEmptyObject({}); // false
 * isNonEmptyObject(null); // false
 * isNonEmptyObject(undefined); // false
 * ```
 */
export function isNonEmptyObject(
  object: Record<string, unknown> | undefined | null,
): object is Record<string, unknown> {
  return object != null && Object.keys(object).length > 0;
}
