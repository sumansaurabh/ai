/**
 * @file infer-agent-tools.ts
 * @description Type utility for inferring tool types from an Agent.
 *
 * This file provides a TypeScript utility type that extracts the tools type
 * from an Agent instance or type. This is useful when you need to work with
 * agent tools in a type-safe manner without explicitly specifying the tools type.
 *
 * Common use cases:
 * - Extracting tool types from agent instances for type annotations
 * - Creating helper functions that work with agent tools
 * - Building type-safe wrappers around agents
 * - Inferring types for UI components that render tool calls
 *
 * @module infer-agent-tools
 */

import { Agent } from './agent';

/**
 * Utility type that extracts the TOOLS type parameter from an Agent.
 *
 * This type uses TypeScript's conditional type inference to extract the tools
 * type from an Agent instance or type. The inferred type represents the complete
 * tool set available to the agent, maintaining full type safety for tool names,
 * parameters, and return values.
 *
 * Type Safety:
 * - Returns the exact TOOLS type from the Agent
 * - Preserves tool names as literal types
 * - Maintains parameter and return type information
 * - Returns 'never' if the input is not an Agent
 *
 * @template AGENT - The agent type to extract tools from
 *
 * @returns The TOOLS type parameter from the agent, or 'never' if not an Agent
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
 *     weather: {
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72 })
 *     },
 *     search: {
 *       description: 'Search',
 *       parameters: z.object({ query: z.string() }),
 *       execute: async ({ query }) => ({ results: [] })
 *     }
 *   }
 * });
 *
 * // Extract tools type from agent
 * type AgentTools = InferAgentTools<typeof agent>;
 * // AgentTools = { weather: Tool<...>, search: Tool<...> }
 *
 * // Use in type-safe functions
 * function getToolNames(tools: AgentTools): string[] {
 *   return Object.keys(tools);
 * }
 *
 * const toolNames = getToolNames(agent.tools);
 * // ['weather', 'search']
 * ```
 *
 * @example
 * ```typescript
 * // Creating type-safe tool execution helpers
 * import { InferAgentTools } from 'ai';
 *
 * function executeToolByName<AGENT extends Agent>(
 *   agent: AGENT,
 *   toolName: keyof InferAgentTools<AGENT>,
 *   args: any
 * ) {
 *   const tool = agent.tools[toolName];
 *   return tool.execute?.(args);
 * }
 *
 * // Type-safe tool execution
 * await executeToolByName(agent, 'weather', { city: 'SF' }); // OK
 * await executeToolByName(agent, 'invalid', {}); // Type error
 * ```
 *
 * @example
 * ```typescript
 * // Building UI components with inferred types
 * import { InferAgentTools } from 'ai';
 *
 * function ToolCallDisplay<AGENT extends Agent>({
 *   agent,
 *   toolCall
 * }: {
 *   agent: AGENT;
 *   toolCall: {
 *     toolName: keyof InferAgentTools<AGENT>;
 *     args: any;
 *   };
 * }) {
 *   const tool = agent.tools[toolCall.toolName];
 *   return (
 *     <div>
 *       <h3>{String(toolCall.toolName)}</h3>
 *       <p>{tool.description}</p>
 *       <pre>{JSON.stringify(toolCall.args, null, 2)}</pre>
 *     </div>
 *   );
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
