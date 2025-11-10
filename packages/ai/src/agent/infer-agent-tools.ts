import { Agent } from './agent';

/**
 * Type utility to extract the tools type from an agent instance.
 *
 * This utility uses conditional type inference to extract the TOOLS type
 * parameter from an Agent type. It's useful for maintaining type safety
 * when working with agent tools in a type-generic context.
 *
 * @template AGENT - The agent type to extract tools from
 * @returns The ToolSet type used by the agent, or never if AGENT is not an Agent type
 *
 * @example
 * const myAgent = new ToolLoopAgent({
 *   tools: { weather: weatherTool, calculator: calcTool }
 * });
 *
 * type MyAgentTools = InferAgentTools<typeof myAgent>;
 * // Type is: { weather: typeof weatherTool, calculator: typeof calcTool }
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
