import { Agent } from './agent';

/**
 * Type utility to infer the tools type from an agent.
 *
 * This conditional type extracts the TOOLS generic parameter from an Agent type,
 * allowing you to work with the tools type in a type-safe manner without
 * explicitly specifying it.
 *
 * This is particularly useful when:
 * - Creating helper functions that work with agent tools
 * - Defining callbacks that receive tool results
 * - Building type-safe wrappers around agents
 *
 * @template AGENT - The agent type to extract tools from.
 *
 * @example
 * ```typescript
 * const myAgent = createAgent({
 *   tools: {
 *     search: { execute: async (input) => ({ results: [] }) },
 *     calculate: { execute: async (input) => ({ result: 0 }) }
 *   }
 * });
 *
 * // Infer the tools type from the agent
 * type MyTools = InferAgentTools<typeof myAgent>;
 * // MyTools is { search: ..., calculate: ... }
 *
 * // Use in a type-safe function
 * function processTools(tools: MyTools) {
 *   // TypeScript knows about search and calculate
 * }
 * ```
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
