import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Infer the UI message type of an agent.
 *
 * This utility type extracts the UI message type from an agent type,
 * which is useful for type-safe message handling in UI components.
 *
 * @template AGENT - The agent type to extract UI message type from
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 * });
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 * // Message type includes all possible UI message types for this agent
 *
 * const messages: Message[] = [
 *   { role: 'user', content: 'Hello' },
 *   { role: 'assistant', content: 'Hi there!' },
 * ];
 * ```
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
