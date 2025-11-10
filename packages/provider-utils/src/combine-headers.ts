/**
 * Combines multiple header objects into a single header object.
 *
 * This utility merges multiple header records, with later headers overriding
 * earlier ones for the same key. Undefined header objects are safely ignored.
 *
 * @param headers - Variable number of header objects to combine. Each can be
 *                  a record of header key-value pairs or undefined.
 * @returns A single merged header object containing all headers, with later
 *          values overriding earlier ones for duplicate keys
 *
 * @example
 * const defaultHeaders = { 'Content-Type': 'application/json' };
 * const authHeaders = { 'Authorization': 'Bearer token' };
 * const combined = combineHeaders(defaultHeaders, authHeaders);
 * // Result: { 'Content-Type': 'application/json', 'Authorization': 'Bearer token' }
 */
export function combineHeaders(
  ...headers: Array<Record<string, string | undefined> | undefined>
): Record<string, string | undefined> {
  return headers.reduce(
    (combinedHeaders, currentHeaders) => ({
      ...combinedHeaders,
      ...(currentHeaders ?? {}),
    }),
    {},
  ) as Record<string, string | undefined>;
}
