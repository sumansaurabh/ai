import { Agent } from './agent';

/**
 * Infer the type of the tools of an agent.
 *
 * This utility type extracts the tool set type from an agent type,
 * which is useful for type-safe tool handling and type inference.
 *
 * @template AGENT - The agent type to extract tools from
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: { ... },
 *     getTime: { ... },
 *   },
 * });
 *
 * type AgentTools = InferAgentTools<typeof agent>;
 * // AgentTools = { getWeather: ..., getTime: ... }
 * ```
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
