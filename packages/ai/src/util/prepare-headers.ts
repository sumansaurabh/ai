/**
 * Prepares HTTP headers by merging provided headers with default headers.
 *
 * This function creates a new Headers object that combines custom headers
 * with default headers. If a header key exists in both sets, the custom
 * header value takes precedence (default headers are only applied when
 * the key is not already present).
 *
 * This is useful for ensuring required headers (like Content-Type, User-Agent)
 * are present while allowing them to be overridden when necessary.
 *
 * @param headers - Custom headers to include. Can be undefined, a Headers object,
 *                  a plain object, or an array of header tuples.
 * @param defaultHeaders - Default headers to apply if not already present.
 *                         Must be a plain object with string keys and values.
 * @returns A new Headers object containing the merged headers.
 *
 * @example
 * ```typescript
 * const headers = prepareHeaders(
 *   { 'Authorization': 'Bearer token' },
 *   { 'Content-Type': 'application/json', 'User-Agent': 'AI SDK' }
 * );
 * // Result: { 'Authorization': 'Bearer token', 'Content-Type': 'application/json', 'User-Agent': 'AI SDK' }
 *
 * const withOverride = prepareHeaders(
 *   { 'Content-Type': 'text/plain' },
 *   { 'Content-Type': 'application/json' }
 * );
 * // Result: { 'Content-Type': 'text/plain' } - custom value takes precedence
 * ```
 */
export function prepareHeaders(
  headers: HeadersInit | undefined,
  defaultHeaders: Record<string, string>,
): Headers {
  const responseHeaders = new Headers(headers ?? {});

  for (const [key, value] of Object.entries(defaultHeaders)) {
    if (!responseHeaders.has(key)) {
      responseHeaders.set(key, value);
    }
  }

  return responseHeaders;
}
