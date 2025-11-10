/**
 * @fileoverview Create a UI message stream from an agent.
 *
 * This module provides functionality to run an agent and stream its output
 * as a UI message stream, which is suitable for building chat interfaces
 * and real-time user experiences.
 *
 * @module create-agent-ui-stream
 */

import { UIMessageStreamOptions } from '../generate-text';
import { Output } from '../generate-text/output';
import { ToolSet } from '../generate-text/tool-set';
import { InferUIMessageChunk } from '../ui-message-stream';
import { convertToModelMessages } from '../ui/convert-to-model-messages';
import { InferUITools, UIMessage } from '../ui/ui-messages';
import { validateUIMessages } from '../ui/validate-ui-messages';
import { AsyncIterableStream } from '../util/async-iterable-stream';
import { Agent } from './agent';

/**
 * Runs an agent and streams the output as a UI message stream.
 *
 * This function executes an agent with UI-formatted messages and returns
 * an async iterable stream of UI message chunks. The stream includes:
 * - Text deltas as the response is generated
 * - Tool invocations as they occur
 * - Tool results when tools complete
 * - Complete messages when steps finish
 *
 * This is the core function for building real-time chat interfaces with agents.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Optional metadata type for messages
 *
 * @param params - Configuration for the agent stream
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (user, assistant, tool messages)
 * @param params.options - Optional custom options for the agent call
 * @param params.onChunk - Optional callback invoked for each stream chunk
 * @param params.onMessage - Optional callback invoked when a complete message is available
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @example
 * ```typescript
 * import { createAgentUIStream, ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 }),
 *     },
 *   },
 * });
 *
 * const messages = [
 *   { role: 'user' as const, content: 'What is the weather in SF?' },
 * ];
 *
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages,
 * });
 *
 * // Stream to the console
 * for await (const chunk of stream) {
 *   if (chunk.type === 'text-delta') {
 *     process.stdout.write(chunk.textDelta);
 *   } else if (chunk.type === 'tool-call') {
 *     console.log(`\nCalling tool: ${chunk.toolName}`);
 *   } else if (chunk.type === 'tool-result') {
 *     console.log(`Tool result:`, chunk.result);
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With callbacks for real-time updates
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
 *     { role: 'user', content: 'Research the latest AI news' },
 *   ],
 *   onChunk: (chunk) => {
 *     // Update UI for each chunk
 *     if (chunk.type === 'text-delta') {
 *       appendToChat(chunk.textDelta);
 *     }
 *   },
 *   onMessage: (message) => {
 *     // Update UI when complete messages are available
 *     if (message.role === 'assistant') {
 *       addCompleteMessage(message);
 *     }
 *   },
 * });
 *
 * // Collect all messages
 * const allMessages = [];
 * for await (const chunk of stream) {
 *   if (chunk.type === 'message') {
 *     allMessages.push(chunk.message);
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Building a chat interface with React
 * import { useEffect, useState } from 'react';
 *
 * function ChatInterface({ agent }) {
 *   const [messages, setMessages] = useState([]);
 *   const [isStreaming, setIsStreaming] = useState(false);
 *
 *   async function sendMessage(content: string) {
 *     const userMessage = { role: 'user', content };
 *     setMessages(prev => [...prev, userMessage]);
 *     setIsStreaming(true);
 *
 *     const stream = await createAgentUIStream({
 *       agent,
 *       messages: [...messages, userMessage],
 *       onChunk: (chunk) => {
 *         // Real-time updates during streaming
 *         if (chunk.type === 'text-delta') {
 *           updateLastMessage(chunk.textDelta);
 *         }
 *       },
 *     });
 *
 *     for await (const chunk of stream) {
 *       if (chunk.type === 'message') {
 *         setMessages(prev => [...prev, chunk.message]);
 *       }
 *     }
 *
 *     setIsStreaming(false);
 *   }
 *
 *   return (
 *     <div>
 *       {messages.map((msg, i) => (
 *         <Message key={i} message={msg} />
 *       ))}
 *       {isStreaming && <LoadingIndicator />}
 *     </div>
 *   );
 * }
 * ```
 */
export async function createAgentUIStream<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  agent,
  messages,
  options,
  ...uiMessageStreamOptions
}: {
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
} & UIMessageStreamOptions<
  UIMessage<MESSAGE_METADATA, never, InferUITools<TOOLS>>
>): Promise<
  AsyncIterableStream<
    InferUIMessageChunk<UIMessage<MESSAGE_METADATA, never, InferUITools<TOOLS>>>
  >
> {
  const validatedMessages = await validateUIMessages<
    UIMessage<MESSAGE_METADATA, never, InferUITools<TOOLS>>
  >({
    messages,
    tools: agent.tools,
  });

  const modelMessages = convertToModelMessages(validatedMessages, {
    tools: agent.tools,
  });

  const result = await agent.stream({
    prompt: modelMessages,
    options: options as CALL_OPTIONS,
  });

  return result.toUIMessageStream(uiMessageStreamOptions);
}
