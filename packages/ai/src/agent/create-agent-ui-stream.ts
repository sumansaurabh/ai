/**
 * Agent UI Stream Module
 *
 * This module provides functions for creating UI message streams from agents,
 * enabling real-time streaming of agent responses in a format suitable for
 * frontend applications.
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
 * Creates a UI message stream from an agent execution.
 *
 * This function runs an agent and converts its output into a stream of UI messages
 * that can be consumed by frontend applications. The stream includes text chunks,
 * tool calls, and other events formatted for easy display in chat interfaces.
 *
 * @template CALL_OPTIONS - Optional call-specific options type
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages (conversation history)
 * @param params.options - Optional call-specific options to pass to the agent
 * @param params.uiMessageStreamOptions - Options for customizing the UI message stream
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @remarks
 * This function:
 * 1. Validates the input UI messages
 * 2. Converts UI messages to model messages
 * 3. Runs the agent with streaming enabled
 * 4. Converts the agent stream to a UI message stream
 *
 * UI message streams are designed for frontend consumption and include:
 * - Text deltas (character-by-character updates)
 * - Tool call invocations and results
 * - Step boundaries and metadata
 * - Proper handling of message roles and content
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, createAgentUIStream } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72, conditions: 'sunny' }),
 *     },
 *   },
 * });
 *
 * // Create UI stream from agent
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
 *     { role: 'user', content: 'What is the weather in San Francisco?' },
 *   ],
 * });
 *
 * // Consume the stream
 * for await (const chunk of stream) {
 *   console.log(chunk); // Text deltas, tool calls, etc.
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom message metadata and stream options
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Hello',
 *       metadata: { userId: '123', timestamp: Date.now() },
 *     },
 *   ],
 *   onChunk: ({ chunk }) => {
 *     console.log('New chunk:', chunk);
 *   },
 *   onFinish: ({ response }) => {
 *     console.log('Stream finished:', response);
 *   },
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
