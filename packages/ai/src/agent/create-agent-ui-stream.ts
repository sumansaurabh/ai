/**
 * @fileoverview
 * Creates a UI message stream from agent execution.
 *
 * This module provides the `createAgentUIStream` function, which runs an agent
 * and streams its output in a UI-friendly message format. It handles message
 * validation, conversion, and streaming for easy integration with UI frameworks.
 *
 * @module create-agent-ui-stream
 *
 * @example Basic usage with React
 * ```typescript
 * import { createAgentUIStream } from 'ai';
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   const stream = await createAgentUIStream({
 *     agent: myAgent,
 *     messages,
 *   });
 *
 *   return new Response(stream.toDataStream());
 * }
 * ```
 *
 * @example With options and metadata
 * ```typescript
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: conversationHistory,
 *   options: { temperature: 0.7 }, // Custom call options
 *   onChunk: async (chunk) => {
 *     console.log('Chunk received:', chunk.type);
 *   },
 * });
 * ```
 *
 * @example Next.js app router integration
 * ```typescript
 * // app/api/chat/route.ts
 * import { createAgentUIStream } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool },
 * });
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   const stream = await createAgentUIStream({
 *     agent,
 *     messages,
 *   });
 *
 *   return new Response(stream.toDataStream(), {
 *     headers: { 'Content-Type': 'text/event-stream' },
 *   });
 * }
 * ```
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
 * This function:
 * 1. Validates the input UI messages
 * 2. Converts UI messages to model messages
 * 3. Executes the agent with streaming enabled
 * 4. Converts the agent's stream to a UI message stream
 *
 * The resulting stream can be consumed directly in UI frameworks
 * or converted to various formats (data stream, Server-Sent Events, etc.).
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history)
 * @param params.options - Optional custom call options for the agent
 * @param params.onChunk - Optional callback invoked for each streamed chunk
 * @param params.onFinish - Optional callback invoked when streaming completes
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @example Streaming with chunk handling
 * ```typescript
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     { role: 'user', content: 'What is the weather?' }
 *   ],
 *   onChunk: async (chunk) => {
 *     if (chunk.type === 'text-delta') {
 *       process.stdout.write(chunk.text);
 *     } else if (chunk.type === 'tool-call') {
 *       console.log('Tool called:', chunk.toolName);
 *     }
 *   },
 *   onFinish: async (message) => {
 *     console.log('Complete message:', message);
 *   },
 * });
 * ```
 *
 * @example Typed messages with metadata
 * ```typescript
 * type MyMetadata = { userId: string; sessionId: string };
 *
 * const stream = await createAgentUIStream<never, typeof tools, never, MyMetadata>({
 *   agent: myAgent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Hello',
 *       metadata: { userId: '123', sessionId: 'abc' }
 *     }
 *   ],
 * });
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
