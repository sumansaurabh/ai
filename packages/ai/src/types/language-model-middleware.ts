import { LanguageModelV3Middleware } from '@ai-sdk/provider';

/**
 * Middleware type for language model operations.
 *
 * This type alias provides a convenient, version-agnostic reference to the
 * language model middleware interface. Middleware enables intercepting and
 * modifying language model requests and responses for purposes such as
 * logging, caching, monitoring, request modification, or response transformation.
 *
 * @see LanguageModelV3Middleware for the complete middleware interface definition
 *
 * @example
 * const rateLimitMiddleware: LanguageModelMiddleware = {
 *   transformParams: async (params) => {
 *     await checkRateLimit();
 *     return params;
 *   },
 *   wrapGenerate: async (generate) => {
 *     const startTime = Date.now();
 *     const result = await generate();
 *     console.log(`Generation took ${Date.now() - startTime}ms`);
 *     return result;
 *   }
 * };
 */
export type LanguageModelMiddleware = LanguageModelV3Middleware;
