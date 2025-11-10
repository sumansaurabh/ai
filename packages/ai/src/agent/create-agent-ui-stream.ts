/**
 * @fileoverview Creates a UI message stream from an agent's execution.
 *
 * This module provides the `createAgentUIStream` function, which runs an agent
 * and streams the output as a UI message stream suitable for frontend consumption.
 * It handles message validation, conversion, and streaming in a format that's
 * compatible with the AI SDK's UI components.
 *
 * @module agent/create-agent-ui-stream
 * @see {@link createAgentUIStreamResponse} for Response object creation
 * @see {@link pipeAgentUIStreamToResponse} for Node.js integration
 *
 * @example
 * ```typescript
 * import { createAgentUIStream } from 'ai';
 *
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     { role: 'user', content: 'Hello!' }
 *   ]
 * });
 *
 * for await (const chunk of stream) {
 *   console.log(chunk);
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
 * This function orchestrates the following:
 * 1. Validates incoming UI messages against the agent's tool schemas
 * 2. Converts UI messages to model message format
 * 3. Executes the agent in streaming mode
 * 4. Converts the agent's output to a UI message stream
 *
 * The returned stream is suitable for consumption by frontend UI components
 * and includes all agent steps, tool calls, and text generation.
 *
 * @template CALL_OPTIONS - Custom options type for the agent call
 * @template TOOLS - ToolSet defining available tools
 * @template OUTPUT - Output schema type for structured generation
 * @template MESSAGE_METADATA - Metadata type for UI messages
 *
 * @param {object} params - Configuration parameters
 * @param {Agent<CALL_OPTIONS, TOOLS, OUTPUT>} params.agent - The agent to execute
 * @param {unknown[]} params.messages - Array of UI messages (will be validated)
 * @param {CALL_OPTIONS} [params.options] - Optional call-specific options
 * @param {UIMessageStreamOptions} params.* - Additional UI stream options
 *
 * @returns {Promise<AsyncIterableStream>} An async iterable stream of UI message chunks
 *
 * @throws {Error} If message validation fails or agent execution errors occur
 *
 * @example
 * ```typescript
 * // Basic usage
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     { role: 'user', content: 'What is the weather?' }
 *   ]
 * });
 *
 * for await (const chunk of stream) {
 *   if (chunk.type === 'text-delta') {
 *     process.stdout.write(chunk.text);
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With options and message metadata
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Search for recent news',
 *       metadata: { userId: '123', timestamp: Date.now() }
 *     }
 *   ],
 *   options: { temperature: 0.8 }
 * });
 * ```
 *
 * @see {@link Agent} for agent interface
 * @see {@link UIMessage} for message format
 * @see {@link createAgentUIStreamResponse} for HTTP response creation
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
