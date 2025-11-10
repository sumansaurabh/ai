import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Type utility to extract the UI message type from an agent instance.
 *
 * This utility combines multiple type inference steps to derive the correct
 * UIMessage type for an agent. It first extracts the agent's tools, then
 * infers the UI-compatible tool types, and finally constructs the appropriate
 * UIMessage type.
 *
 * This is useful for ensuring type safety when rendering agent interactions
 * in user interfaces, particularly when displaying tool calls and results.
 *
 * @template AGENT - The agent type to extract UI message type from
 * @returns The UIMessage type appropriate for the agent's tool set
 *
 * @example
 * const myAgent = new ToolLoopAgent({
 *   tools: { search: searchTool, calculate: calcTool }
 * });
 *
 * type MyAgentMessage = InferAgentUIMessage<typeof myAgent>;
 * // Use this type for rendering agent messages in UI components
 * function renderMessage(message: MyAgentMessage) {
 *   // Type-safe access to tool calls and results
 * }
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
