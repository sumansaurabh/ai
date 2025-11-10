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
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured outputs
 * @template MESSAGE_METADATA - Custom metadata type for UI messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages (will be validated and converted)
 * @param params.options - Optional custom call options for the agent
 * @param params.uiMessageStreamOptions - Additional options for UI message stream formatting
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @remarks
 * This function:
 * 1. Validates the input UI messages against the agent's tool schemas
 * 2. Converts UI messages to model messages format
 * 3. Streams the agent's response
 * 4. Converts the stream back to UI message format
 *
 * UI message streams are designed for frontend consumption and include
 * properly formatted tool calls, results, and text content.
 *
 * @example
 * ```typescript
 * import { createAgentUIStream } from '@ai-sdk/agent';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... }
 * });
 *
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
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
 * With custom message metadata:
 * ```typescript
 * type MyMetadata = { userId: string; timestamp: number };
 *
 * const stream = await createAgentUIStream<never, typeof tools, never, MyMetadata>({
 *   agent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Hello',
 *       metadata: { userId: 'user-123', timestamp: Date.now() }
 *     }
 *   ]
 * });
 * ```
 *
 * @see {@link createAgentUIStreamResponse} for creating HTTP responses
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse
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
