/**
 * @file create-agent-ui-stream.ts
 * @description Creates a UI message stream from an agent execution.
 *
 * This file provides the core functionality for running an agent and converting
 * its output into a stream of UI-friendly message chunks. This stream can be
 * consumed by frontend frameworks to display agent output in real-time.
 *
 * The function handles:
 * - Validation of incoming UI messages
 * - Conversion of UI messages to model-compatible format
 * - Agent execution
 * - Streaming of results as UI message chunks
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
 * Runs an agent and returns its output as a UI message stream.
 *
 * This function is the foundation for integrating agents with UI frameworks.
 * It takes UI messages (typically from a chat interface), validates them,
 * executes the agent, and returns a stream of UI message chunks that can
 * be rendered progressively in the UI.
 *
 * The stream emits various chunk types as the agent runs:
 * - Text chunks: Generated text content
 * - Tool call chunks: When the agent invokes tools
 * - Tool result chunks: Results from tool executions
 * - Step finish chunks: When each step completes
 * - Finish chunks: When the agent completes
 *
 * Workflow:
 * 1. Validates incoming UI messages against the agent's tool schema
 * 2. Converts UI messages to model-compatible format
 * 3. Executes the agent with streaming enabled
 * 4. Transforms the agent's stream to UI message chunks
 *
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The structured output schema type
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history + new message)
 * @param params.options - Optional custom call options for the agent
 * @param params.uiMessageStreamOptions - Additional options for UI message stream formatting
 *
 * @returns An async iterable stream of UI message chunks
 *
 * @throws {Error} If message validation fails (invalid tool calls, missing tools, etc.)
 *
 * @example
 * ```typescript
 * import { createAgentUIStream } from 'ai';
 * import { myAgent } from './agent';
 *
 * // In a Next.js API route or similar
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   const stream = await createAgentUIStream({
 *     agent: myAgent,
 *     messages: messages
 *   });
 *
 *   // Process chunks as they arrive
 *   for await (const chunk of stream) {
 *     console.log('Chunk:', chunk);
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom message metadata
 * const stream = await createAgentUIStream<never, typeof tools, never, { userId: string }>({
 *   agent: myAgent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Hello',
 *       metadata: { userId: 'user-123' }
 *     }
 *   ]
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With custom call options
 * type CallOptions = { temperature: number };
 *
 * const stream = await createAgentUIStream<CallOptions, typeof tools>({
 *   agent: myAgent,
 *   messages: messages,
 *   options: { temperature: 0.9 }
 * });
 * ```
 *
 * @see {@link createAgentUIStreamResponse} for returning a Response object
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse
 * @see {@link Agent} for the agent interface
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
