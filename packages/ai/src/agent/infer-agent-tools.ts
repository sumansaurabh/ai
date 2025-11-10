import { Agent } from './agent';

/**
 * Utility type to infer the tools type from an agent.
 *
 * @template AGENT - The agent type to extract tools from
 *
 * @remarks
 * This type helper extracts the TOOLS type parameter from an Agent type.
 * Useful for creating type-safe functions and components that work with
 * agent tools without explicitly specifying the tool types.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from '@ai-sdk/agent';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     calculator: {
 *       description: 'Perform calculations',
 *       parameters: z.object({ expression: z.string() }),
 *       execute: async ({ expression }) => eval(expression)
 *     },
 *     weather: {
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => fetchWeather(city)
 *     }
 *   }
 * });
 *
 * // Infer the tools type
 * type MyAgentTools = InferAgentTools<typeof agent>;
 * // Type is: { calculator: ..., weather: ... }
 *
 * // Use in a function
 * function processToolResults<T extends Agent>(
 *   agent: T,
 *   results: Record<keyof InferAgentTools<T>, any>
 * ) {
 *   // Type-safe access to tool results
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
