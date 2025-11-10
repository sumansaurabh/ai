/**
 * @fileoverview Type utility for inferring agent tool types.
 *
 * This module provides the `InferAgentTools` type utility, which extracts
 * the tools type from an Agent. This is useful for creating type-safe code
 * that works with agent tools without explicitly specifying the tool types.
 *
 * @module agent/infer-agent-tools
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types
 *
 * @example
 * ```typescript
 * import { InferAgentTools } from 'ai';
 *
 * const myAgent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { search: searchTool, calculator: calcTool }
 * });
 *
 * // Infer the tools type
 * type MyAgentTools = InferAgentTools<typeof myAgent>;
 * // Result: { search: typeof searchTool, calculator: typeof calcTool }
 * ```
 */

import { Agent } from './agent';

/**
 * Type utility to extract the tools type from an Agent.
 *
 * This utility uses conditional type inference to extract the TOOLS type parameter
 * from an Agent type. It's particularly useful when you need to work with agent
 * tools in a type-safe manner without manually specifying the tool types.
 *
 * @template AGENT - The agent type to extract tools from
 *
 * @returns The ToolSet type if AGENT is an Agent, otherwise never
 *
 * @example
 * ```typescript
 * // Define an agent with tools
 * const weatherAgent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     getWeather: tool({
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72 })
 *     })
 *   }
 * });
 *
 * // Infer tools type
 * type WeatherTools = InferAgentTools<typeof weatherAgent>;
 *
 * // Use in function signatures
 * function processTools(tools: WeatherTools) {
 *   // Type-safe access to tools
 *   tools.getWeather;
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Use with generic functions
 * function createToolWrapper<A extends Agent>(agent: A) {
 *   type Tools = InferAgentTools<A>;
 *
 *   return {
 *     agent,
 *     getToolNames: () => Object.keys(agent.tools) as Array<keyof Tools>
 *   };
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types from agents
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
