import { JSONValue as OriginalJSONValue } from '@ai-sdk/provider';
import { z } from 'zod/v4';

/**
 * Zod schema for validating JSON values.
 *
 * This recursive schema validates any valid JSON value including primitives,
 * objects, and arrays. It uses lazy evaluation to handle circular references
 * in nested structures.
 *
 * Supported types:
 * - null
 * - string
 * - number
 * - boolean
 * - objects (with string keys and optional JSON values)
 * - arrays of JSON values
 *
 * @example
 * const data = { name: 'Alice', age: 30, tags: ['dev', 'ai'] };
 * const validated = jsonValueSchema.parse(data);
 */
export const jsonValueSchema: z.ZodType<JSONValue> = z.lazy(() =>
  z.union([
    z.null(),
    z.string(),
    z.number(),
    z.boolean(),
    z.record(z.string(), jsonValueSchema.optional()),
    z.array(jsonValueSchema),
  ]),
);

/**
 * Type representing any valid JSON value.
 *
 * This type encompasses all possible JSON data types: null, string, number,
 * boolean, object (with string keys), and array. It's used throughout the SDK
 * for type-safe JSON handling.
 *
 * @example
 * const value: JSONValue = { user: 'Alice', count: 42, active: true };
 * const array: JSONValue = [1, 2, 'three', { nested: true }];
 * const primitive: JSONValue = 'hello';
 */
export type JSONValue = OriginalJSONValue;
