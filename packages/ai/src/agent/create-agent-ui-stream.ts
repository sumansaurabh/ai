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
 * @typeParam CALL_OPTIONS - Type of custom options for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Type of metadata attached to messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages representing the conversation history
 * @param params.options - Optional custom options for the agent call
 * @param params.uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves to an async iterable stream of UI message chunks
 *
 * @remarks
 * This function provides a high-level interface for running agents with UI frameworks.
 * It handles the complete flow:
 *
 * 1. **Validates UI messages**: Ensures messages are properly formatted and tools are valid
 * 2. **Converts to model messages**: Transforms UI messages to the format expected by the LLM
 * 3. **Streams agent execution**: Runs the agent and streams results in real-time
 * 4. **Converts to UI format**: Transforms the stream back to UI message format
 *
 * **Use Cases:**
 * - Building chat interfaces with React, Vue, or other UI frameworks
 * - Streaming agent responses to the frontend
 * - Displaying tool calls and results in the UI
 * - Real-time progress updates
 *
 * **Message Format:**
 * UI messages should follow this structure:
 * ```typescript
 * {
 *   role: 'user' | 'assistant' | 'system',
 *   content: string | Array<ContentPart>,
 *   metadata?: MESSAGE_METADATA,
 *   toolInvocations?: Array<ToolInvocation>,
 * }
 * ```
 *
 * **Stream Output:**
 * The stream emits chunks that can be:
 * - Text deltas
 * - Tool call events
 * - Tool result events
 * - Metadata updates
 *
 * @example
 * ```typescript
 * import { createAgentUIStream } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * // Create an agent
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: weatherTool,
 *   },
 * });
 *
 * // Create UI stream
 * const stream = await createAgentUIStream({
 *   agent,
 *   messages: [
 *     { role: 'user', content: 'What is the weather in Tokyo?' },
 *   ],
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
 * // With custom options
 * type MyOptions = { userId: string };
 *
 * const stream = await createAgentUIStream({
 *   agent: myAgent,
 *   messages: [
 *     { role: 'user', content: 'Help me' },
 *   ],
 *   options: {
 *     userId: '123',
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With message metadata
 * type MessageMetadata = { timestamp: number; userId: string };
 *
 * const stream = await createAgentUIStream<never, typeof tools, never, MessageMetadata>({
 *   agent,
 *   messages: [
 *     {
 *       role: 'user',
 *       content: 'Hello',
 *       metadata: { timestamp: Date.now(), userId: '123' },
 *     },
 *   ],
 * });
 * ```
 *
 * @example
 * ```typescript
 * // React integration example
 * import { useChat } from 'ai/react';
 *
 * function ChatComponent() {
 *   const { messages, input, handleInputChange, handleSubmit } = useChat({
 *     api: '/api/chat',
 *   });
 *
 *   return (
 *     <div>
 *       {messages.map(message => (
 *         <div key={message.id}>
 *           <strong>{message.role}:</strong> {message.content}
 *           {message.toolInvocations?.map(tool => (
 *             <div key={tool.toolCallId}>
 *               Tool: {tool.toolName}
 *             </div>
 *           ))}
 *         </div>
 *       ))}
 *       <form onSubmit={handleSubmit}>
 *         <input value={input} onChange={handleInputChange} />
 *       </form>
 *     </div>
 *   );
 * }
 *
 * // API route (Next.js)
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   const stream = await createAgentUIStream({
 *     agent: myAgent,
 *     messages,
 *   });
 *
 *   return new Response(stream);
 * }
 * ```
 *
 * @throws {Error} If message validation fails
 * @throws {Error} If message conversion fails
 * @throws {Error} If agent execution fails
 *
 * @see {@link createAgentUIStreamResponse} for Response wrapper
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse integration
 * @see {@link Agent.stream} for the underlying streaming method
 * @see {@link UIMessage} for message format details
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
