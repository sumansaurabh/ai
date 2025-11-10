/**
 * @fileoverview
 * Type utility for inferring UI message types from agents.
 *
 * This module provides a type helper that extracts the appropriate UI message
 * type from an agent, ensuring type safety when working with agent messages
 * in UI components.
 *
 * @module infer-agent-ui-message
 *
 * @example Basic usage
 * ```typescript
 * import { InferAgentUIMessage } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool, calculatorTool },
 * });
 *
 * // Infer the UI message type from the agent
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * // Now Message is correctly typed with the agent's tools
 * const messages: Message[] = [
 *   { role: 'user', content: 'What is the weather?' },
 *   {
 *     role: 'assistant',
 *     content: '',
 *     toolInvocations: [{
 *       state: 'result',
 *       toolCallId: '1',
 *       toolName: 'weatherTool',
 *       args: { location: 'NYC' },
 *       result: 'Sunny, 72°F',
 *     }],
 *   },
 * ];
 * ```
 *
 * @example With React components
 * ```typescript
 * import { InferAgentUIMessage } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 * });
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * function ChatMessage({ message }: { message: Message }) {
 *   if (message.role === 'user') {
 *     return <UserMessage content={message.content} />;
 *   }
 *
 *   if (message.role === 'assistant') {
 *     return (
 *       <AssistantMessage
 *         content={message.content}
 *         toolInvocations={message.toolInvocations}
 *       />
 *     );
 *   }
 *
 *   return null;
 * }
 * ```
 *
 * @example Type-safe message handling
 * ```typescript
 * import { InferAgentUIMessage } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { searchTool, analyzeTool },
 * });
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * function processMessages(messages: Message[]) {
 *   for (const message of messages) {
 *     if (message.role === 'assistant' && message.toolInvocations) {
 *       for (const invocation of message.toolInvocations) {
 *         // TypeScript knows the available tool names
 *         if (invocation.toolName === 'searchTool') {
 *           console.log('Search performed:', invocation.args);
 *         }
 *       }
 *     }
 *   }
 * }
 * ```
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Infer the UI message type from an agent.
 *
 * This type utility extracts the correct UI message type from an agent,
 * including the tools available to that agent. This ensures type safety
 * when working with messages in UI components and message handlers.
 *
 * @typeParam AGENT - The agent type to infer from
 *
 * @example
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool },
 * });
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 * // Message is now UIMessage with weatherTool properly typed
 * ```
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
