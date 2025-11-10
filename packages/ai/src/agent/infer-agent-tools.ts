/**
 * @fileoverview
 * Type utility for inferring tool types from agents.
 *
 * This module provides a type helper that extracts the tools type from an agent,
 * enabling type-safe access to the agent's available tools.
 *
 * @module infer-agent-tools
 *
 * @example Basic usage
 * ```typescript
 * import { InferAgentTools } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     weatherTool: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => `Weather in ${location}`,
 *     },
 *     calculatorTool: {
 *       description: 'Calculate',
 *       parameters: z.object({ expression: z.string() }),
 *       execute: async ({ expression }) => eval(expression),
 *     },
 *   },
 * });
 *
 * // Extract the tools type from the agent
 * type Tools = InferAgentTools<typeof agent>;
 * // Tools is { weatherTool: ..., calculatorTool: ... }
 * ```
 *
 * @example Type-safe tool access
 * ```typescript
 * import { InferAgentTools } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 * });
 *
 * type Tools = InferAgentTools<typeof agent>;
 *
 * // TypeScript knows the available tool names
 * function logToolNames(tools: Tools) {
 *   const names = Object.keys(tools);
 *   console.log('Available tools:', names);
 * }
 *
 * logToolNames(agent.tools);
 * ```
 *
 * @example Using with generics
 * ```typescript
 * import { InferAgentTools } from 'ai';
 *
 * function createToolHandler<T extends Agent>(agent: T) {
 *   type Tools = InferAgentTools<T>;
 *
 *   return {
 *     agent,
 *     tools: agent.tools as Tools,
 *     getToolNames: () => Object.keys(agent.tools),
 *   };
 * }
 * ```
 */

import { Agent } from './agent';

/**
 * Infer the tools type from an agent.
 *
 * This type utility extracts the tools type from an agent type parameter,
 * providing compile-time type safety when working with agent tools.
 *
 * @typeParam AGENT - The agent type to extract tools from
 *
 * @returns The tools type if AGENT is an Agent, otherwise never
 *
 * @example
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool, calculatorTool },
 * });
 *
 * type Tools = InferAgentTools<typeof agent>;
 * // Tools is the type of { weatherTool, calculatorTool }
 * ```
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
