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
 * Runs the agent and streams the output as a UI message stream.
 *
 * This function is useful for integrating agents with UI frameworks like React, Vue, or Svelte.
 * It converts the agent's output into a stream of UI messages that can be easily consumed
 * by frontend components.
 *
 * @template CALL_OPTIONS - The type of call-specific options
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The type of structured output
 * @template MESSAGE_METADATA - The type of metadata attached to messages
 *
 * @param agent - The agent to run
 * @param messages - The input UI messages (will be validated and converted to model messages)
 * @param options - Optional call-specific options to pass to the agent
 * @param uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @example
 * ```typescript
 * import { createAgentUIStream } from 'ai';
 *
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     { role: 'user', content: 'What is the weather?' }
 *   ],
 * });
 *
 * for await (const chunk of stream) {
 *   console.log(chunk);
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
