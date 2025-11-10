/**
 * @fileoverview
 * Type utility for inferring agent tool types.
 *
 * This module provides a TypeScript utility type for extracting the tools
 * type from an agent instance, enabling type-safe tool operations.
 *
 * @module agent/infer-agent-tools
 */

import { Agent } from './agent';

/**
 * Utility type to infer the tools type from an agent.
 *
 * This type extracts the `TOOLS` type parameter from an {@link Agent} type,
 * allowing you to work with agent tools in a type-safe manner without
 * manually specifying the tools type.
 *
 * @typeParam AGENT - The agent type to extract tools from
 *
 * @returns The tools type if AGENT is an Agent, otherwise `never`
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 })
 *     }
 *   }
 * });
 *
 * // Infer tools type from agent
 * type AgentTools = InferAgentTools<typeof agent>;
 *
 * // Use in type-safe functions
 * function getToolName(tools: AgentTools): keyof AgentTools {
 *   return 'getWeather'; // Type-safe!
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
