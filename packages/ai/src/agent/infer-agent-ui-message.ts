/**
 * Agent UI Message Type Inference Module
 *
 * This module provides utility types for inferring UI message types from agents,
 * enabling type-safe message handling in frontend applications.
 *
 * @module infer-agent-ui-message
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Infers the UI message type from an Agent.
 *
 * This utility type extracts and constructs the appropriate UIMessage type
 * for an agent, including the correct tool types for type-safe message handling
 * in frontend applications.
 *
 * @template AGENT - The agent type to infer the UI message type from
 *
 * @returns A UIMessage type with the agent's tools properly typed
 *
 * @remarks
 * This type is essential when building chat UIs or message-based interfaces
 * that interact with agents. It ensures:
 * - Type-safe tool invocations in messages
 * - Correct message structure for UI rendering
 * - Proper typing of tool results
 * - Type safety when working with message arrays
 *
 * The inferred type includes:
 * - Message role (user, assistant, system)
 * - Message content (text or structured)
 * - Tool calls with properly typed arguments
 * - Tool results with properly typed outputs
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather information',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         return { temp: 72, conditions: 'sunny' };
 *       },
 *     },
 *   },
 * });
 *
 * // Infer the UI message type
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * // Type-safe message array
 * const messages: Message[] = [
 *   {
 *     role: 'user',
 *     content: 'What is the weather in San Francisco?',
 *   },
 *   {
 *     role: 'assistant',
 *     content: 'Let me check the weather for you.',
 *     toolInvocations: [
 *       {
 *         state: 'result',
 *         toolCallId: '1',
 *         toolName: 'getWeather',
 *         args: { location: 'San Francisco' },
 *         result: { temp: 72, conditions: 'sunny' },
 *       },
 *     ],
 *   },
 * ];
 * ```
 *
 * @example
 * ```typescript
 * // Create a type-safe chat component
 * import { useState } from 'react';
 * import { InferAgentUIMessage, createAgentUIStreamResponse } from 'ai';
 *
 * type ChatMessage = InferAgentUIMessage<typeof agent>;
 *
 * function ChatInterface() {
 *   const [messages, setMessages] = useState<ChatMessage[]>([]);
 *
 *   const sendMessage = async (content: string) => {
 *     // Add user message
 *     const userMessage: ChatMessage = {
 *       role: 'user',
 *       content,
 *     };
 *
 *     setMessages([...messages, userMessage]);
 *
 *     // Get agent response
 *     const response = await fetch('/api/chat', {
 *       method: 'POST',
 *       body: JSON.stringify({ messages: [...messages, userMessage] }),
 *     });
 *
 *     // Handle streaming response...
 *   };
 *
 *   return (
 *     <div>
 *       {messages.map((msg, i) => (
 *         <MessageBubble key={i} message={msg} />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Type-safe message validation
 * function validateMessage(message: unknown): message is InferAgentUIMessage<typeof agent> {
 *   if (typeof message !== 'object' || message === null) return false;
 *
 *   const msg = message as any;
 *
 *   // Check required fields
 *   if (!['user', 'assistant', 'system'].includes(msg.role)) return false;
 *   if (typeof msg.content !== 'string') return false;
 *
 *   // Validate tool invocations if present
 *   if (msg.toolInvocations) {
 *     if (!Array.isArray(msg.toolInvocations)) return false;
 *
 *     for (const invocation of msg.toolInvocations) {
 *       if (!['result', 'call'].includes(invocation.state)) return false;
 *       if (typeof invocation.toolName !== 'string') return false;
 *     }
 *   }
 *
 *   return true;
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Create a message builder utility
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * class MessageBuilder {
 *   static user(content: string): Message {
 *     return { role: 'user', content };
 *   }
 *
 *   static assistant(content: string): Message {
 *     return { role: 'assistant', content };
 *   }
 *
 *   static system(content: string): Message {
 *     return { role: 'system', content };
 *   }
 * }
 *
 * const conversation: Message[] = [
 *   MessageBuilder.system('You are a helpful assistant.'),
 *   MessageBuilder.user('Hello!'),
 *   MessageBuilder.assistant('Hi! How can I help you today?'),
 * ];
 * ```
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
