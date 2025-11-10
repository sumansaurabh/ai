/**
 * @fileoverview
 * Type utility for inferring agent UI message types.
 *
 * This module provides a TypeScript utility type for deriving the UI message
 * type from an agent, useful for type-safe UI message handling.
 *
 * @module agent/infer-agent-ui-message
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Utility type to infer the UI message type from an agent.
 *
 * This type extracts the tools from an {@link Agent} and constructs the
 * corresponding {@link UIMessage} type, which is used for type-safe message
 * handling in UI frameworks like React.
 *
 * The inferred type includes:
 * - Standard message properties (role, content, etc.)
 * - Tool invocations and results specific to the agent's tools
 * - Proper typing for tool calls and tool results
 *
 * @typeParam AGENT - The agent type to derive the UI message type from
 *
 * @returns A UIMessage type with the agent's tools, or the base UIMessage if AGENT is not an Agent
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({
 *         location: z.string()
 *       }),
 *       execute: async ({ location }) => ({ temp: 72, condition: 'sunny' })
 *     }
 *   }
 * });
 *
 * // Infer the UI message type
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * // Use in React components
 * function ChatMessage({ message }: { message: Message }) {
 *   if (message.role === 'assistant' && message.toolInvocations) {
 *     for (const invocation of message.toolInvocations) {
 *       // TypeScript knows about 'getWeather' tool
 *       if (invocation.toolName === 'getWeather') {
 *         console.log(invocation.args.location); // Type-safe!
 *       }
 *     }
 *   }
 *   return <div>{message.content}</div>;
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Use with useChat hook
 * import { useChat } from 'ai/react';
 *
 * function ChatComponent() {
 *   const { messages, input, handleSubmit } = useChat<Message>({
 *     api: '/api/chat'
 *   });
 *
 *   return (
 *     <div>
 *       {messages.map((message: Message) => (
 *         <div key={message.id}>
 *           {message.content}
 *           {message.toolInvocations?.map(tool => (
 *             <div key={tool.toolCallId}>
 *               Tool: {tool.toolName}
 *             </div>
 *           ))}
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Type-safe message validation
 * function validateMessage(message: unknown, agent: typeof myAgent): message is InferAgentUIMessage<typeof agent> {
 *   type ExpectedMessage = InferAgentUIMessage<typeof agent>;
 *   // Validation logic here
 *   return true;
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentTools} for inferring just the tools type
 * @see {@link UIMessage} for the base UI message type
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
