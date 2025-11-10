/**
 * @fileoverview
 * Creates a UI message stream from agent execution.
 *
 * This module provides the core function for running an agent and streaming
 * its output in a format suitable for UI frameworks like React and Next.js.
 *
 * @module agent/create-agent-ui-stream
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
 * This function is the primary way to integrate agents with UI frameworks. It:
 * 1. Validates the input UI messages
 * 2. Converts them to model messages
 * 3. Runs the agent in streaming mode
 * 4. Transforms the output to a UI-friendly message stream
 *
 * The resulting stream can be consumed directly in React components using
 * `useChat` or similar hooks, or piped to a response object for server-side streaming.
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The type of structured output from the agent
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (typically from a chat interface)
 * @param params.options - Optional custom call options for the agent
 * @param params.onChunk - Optional callback for each stream chunk
 * @param params.onFinish - Optional callback when streaming completes
 *
 * @returns A promise resolving to an async iterable stream of UI message chunks
 *
 * @throws {Error} If message validation fails or the agent execution fails
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, createAgentUIStream } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... *\/ }
 * });
 *
 * // Create a UI stream
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
 *     { role: 'user', content: 'Hello!' },
 *     { role: 'assistant', content: 'Hi! How can I help?' },
 *     { role: 'user', content: 'What is the weather?' }
 *   ]
 * });
 *
 * // Consume the stream
 * for await (const chunk of stream) {
 *   console.log(chunk);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // In a Next.js App Router API route
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   const stream = await createAgentUIStream({
 *     agent: myAgent,
 *     messages,
 *     onFinish: async ({ message }) => {
 *       // Save to database
 *       await db.messages.insert(message);
 *     }
 *   });
 *
 *   // Convert to Response with proper streaming
 *   return new Response(stream.toDataStream(), {
 *     headers: { 'Content-Type': 'text/event-stream' }
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom message metadata and callbacks
 * const stream = await createAgentUIStream<never, typeof tools, never, { userId: string }>({
 *   agent,
 *   messages: [
 *     { role: 'user', content: 'Hello', metadata: { userId: '123' } }
 *   ],
 *   onChunk: async (chunk) => {
 *     // Process each chunk as it arrives
 *     console.log('New chunk:', chunk);
 *   },
 *   onFinish: async ({ message, finishReason }) => {
 *     console.log('Streaming complete:', finishReason);
 *   }
 * });
 * ```
 *
 * @see {@link createAgentUIStreamResponse} for creating HTTP Response objects
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse integration
 * @see {@link Agent.stream} for the underlying agent streaming method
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
