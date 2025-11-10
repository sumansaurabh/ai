import { EmbeddingModelV3Middleware } from '@ai-sdk/provider';

/**
 * Middleware type for embedding model operations.
 *
 * This type alias provides a convenient, version-agnostic reference to the
 * embedding model middleware interface. Middleware allows intercepting and
 * modifying embedding requests and responses for cross-cutting concerns like
 * logging, caching, monitoring, or request transformation.
 *
 * @see EmbeddingModelV3Middleware for the complete middleware interface definition
 *
 * @example
 * const loggingMiddleware: EmbeddingModelMiddleware = {
 *   transformParams: async (params) => {
 *     console.log('Embedding request:', params);
 *     return params;
 *   },
 *   wrapGenerate: async (generate) => {
 *     const result = await generate();
 *     console.log('Embedding generated');
 *     return result;
 *   }
 * };
 */
export type EmbeddingModelMiddleware = EmbeddingModelV3Middleware;
