/**
 * @fileoverview Type utilities for inferring agent tool types.
 *
 * This module provides TypeScript utility types for extracting tool types
 * from agent instances, enabling type-safe tool handling.
 *
 * @module infer-agent-tools
 */

import { Agent } from './agent';

/**
 * Infers the tool set type from an Agent instance.
 *
 * This utility type extracts the TOOLS type parameter from an Agent,
 * allowing you to work with agent tools in a type-safe manner without
 * needing to manually specify the tool types.
 *
 * @typeParam AGENT - The agent type to extract tools from
 *
 * @returns The inferred tool set type, or `never` if not an Agent
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 }),
 *     },
 *     getCurrentTime: {
 *       description: 'Get current time',
 *       parameters: z.object({}),
 *       execute: async () => new Date().toISOString(),
 *     },
 *   },
 * });
 *
 * // Extract the tools type
 * type MyAgentTools = InferAgentTools<typeof agent>;
 * // Type: { getWeather: ..., getCurrentTime: ... }
 *
 * // Use in functions that work with agent tools
 * function processToolResult<T extends Agent>(
 *   agent: T,
 *   toolName: keyof InferAgentTools<T>,
 *   result: any
 * ) {
 *   // Type-safe tool processing
 *   console.log(`Tool ${String(toolName)} returned:`, result);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Building generic agent utilities
 * import { Agent, InferAgentTools } from 'ai';
 *
 * function createToolMonitor<A extends Agent>(agent: A) {
 *   type Tools = InferAgentTools<A>;
 *   const toolCallCounts = new Map<keyof Tools, number>();
 *
 *   return {
 *     recordToolCall(toolName: keyof Tools) {
 *       toolCallCounts.set(
 *         toolName,
 *         (toolCallCounts.get(toolName) || 0) + 1
 *       );
 *     },
 *     getStats() {
 *       return Object.fromEntries(toolCallCounts);
 *     },
 *   };
 * }
 *
 * const monitor = createToolMonitor(agent);
 * monitor.recordToolCall('getWeather'); // Type-safe
 * ```
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
