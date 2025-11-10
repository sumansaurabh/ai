import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Parameters for calling an agent's `generate()` or `stream()` methods.
 *
 * @typeParam CALL_OPTIONS - Type of custom options that can be passed to each agent call.
 *                            Use `never` if no custom options are needed.
 *
 * @remarks
 * This type enforces that you provide either `prompt` or `messages`, but not both.
 * If `CALL_OPTIONS` is not `never`, you must also provide the `options` parameter.
 *
 * @example
 * ```typescript
 * // Using a string prompt
 * await agent.generate({
 *   prompt: 'What is the weather today?'
 * });
 *
 * // Using message array
 * await agent.generate({
 *   messages: [
 *     { role: 'user', content: 'Hello' },
 *     { role: 'assistant', content: 'Hi there!' },
 *     { role: 'user', content: 'How are you?' }
 *   ]
 * });
 *
 * // With custom options
 * type MyOptions = { userId: string; context: string };
 * await agent.generate({
 *   prompt: 'Help me',
 *   options: { userId: '123', context: 'work' }
 * });
 * ```
 */
export type AgentCallParameters<CALL_OPTIONS> = ([CALL_OPTIONS] extends [never]
  ? { options?: never }
  : { options: CALL_OPTIONS }) &
  (
    | {
        /**
         * A prompt for the agent. Can be either:
         * - A string: Simple text prompt
         * - An array of `ModelMessage`: Structured conversation history
         *
         * @remarks
         * You can either use `prompt` or `messages` but not both.
         *
         * @example
         * ```typescript
         * // String prompt
         * prompt: 'What is AI?'
         *
         * // Message array
         * prompt: [
         *   { role: 'user', content: 'What is AI?' },
         *   { role: 'assistant', content: 'AI stands for...' },
         *   { role: 'user', content: 'Tell me more' }
         * ]
         * ```
         */
        prompt: string | Array<ModelMessage>;

        /**
         * A list of messages representing the conversation history.
         *
         * @remarks
         * You can either use `prompt` or `messages` but not both.
         * This is an alternative to the `prompt` parameter.
         */
        messages?: never;
      }
    | {
        /**
         * A list of messages representing the conversation history.
         *
         * @remarks
         * You can either use `prompt` or `messages` but not both.
         *
         * @example
         * ```typescript
         * messages: [
         *   { role: 'user', content: 'Hello' },
         *   { role: 'assistant', content: 'Hi!' },
         *   { role: 'user', content: 'How are you?' }
         * ]
         * ```
         */
        messages: Array<ModelMessage>;

        /**
         * A prompt for the agent.
         *
         * @remarks
         * You can either use `prompt` or `messages` but not both.
         * This is an alternative to the `messages` parameter.
         */
        prompt?: never;
      }
  );

/**
 * Core interface that all agents must implement.
 *
 * An Agent receives a prompt (text or messages) and generates or streams an output
 * that consists of steps, tool calls, data parts, etc. Agents can execute multi-step
 * reasoning, use tools, and generate structured outputs.
 *
 * @typeParam CALL_OPTIONS - Type of custom options that can be passed to each agent call.
 *                            Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Must extend `ToolSet`.
 * @typeParam OUTPUT - The structured output schema. Use `never` if no structured output is needed.
 *
 * @remarks
 * You can implement your own Agent by implementing this interface,
 * or use the built-in `ToolLoopAgent` class which provides a complete implementation.
 *
 * The agent interface is versioned (`version: 'agent-v1'`) to enable backward compatibility
 * as the interface evolves.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       },
 *     },
 *   },
 * });
 *
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in Tokyo?',
 * });
 *
 * console.log(result.text);
 * console.log(result.toolCalls);
 * console.log(result.usage);
 * ```
 *
 * @see {@link ToolLoopAgent} for the main implementation
 * @see {@link AgentCallParameters} for call parameter details
 */
export interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> {
  /**
   * The specification version of the agent interface.
   *
   * @remarks
   * This version field enables backward compatibility as the agent interface evolves.
   * Current version is `'agent-v1'`.
   *
   * @defaultValue `'agent-v1'`
   */
  readonly version: 'agent-v1';

  /**
   * Optional identifier for the agent.
   *
   * @remarks
   * Useful for logging, telemetry, debugging, and tracking different agent instances.
   * If not provided, the agent will have no identifier.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   id: 'customer-support-agent-v1',
   *   model: openai('gpt-4'),
   * });
   *
   * console.log(agent.id); // 'customer-support-agent-v1'
   * ```
   */
  readonly id: string | undefined;

  /**
   * The tools that the agent can use.
   *
   * @remarks
   * This is a readonly property that returns the tool set configured for the agent.
   * Tools enable the agent to perform actions like fetching data, making API calls,
   * or executing computations.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     getWeather: weatherTool,
   *     sendEmail: emailTool,
   *   },
   * });
   *
   * console.log(Object.keys(agent.tools)); // ['getWeather', 'sendEmail']
   * ```
   */
  readonly tools: TOOLS;

  /**
   * Generates an output from the agent (non-streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   *
   * @returns A promise that resolves to `GenerateTextResult<TOOLS, OUTPUT>` containing:
   *          - `text`: The generated text
   *          - `toolCalls`: Array of tool calls made during generation
   *          - `toolResults`: Array of tool execution results
   *          - `steps`: Array of all steps taken
   *          - `usage`: Token usage information
   *          - `finishReason`: Reason why generation stopped
   *
   * @remarks
   * This method executes the agent synchronously and returns the complete result
   * once all processing is done. For real-time streaming, use the `stream()` method instead.
   *
   * The agent may execute multiple steps, calling tools and the LLM iteratively
   * until a completion condition is met.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is the weather in Tokyo?',
   * });
   *
   * console.log(result.text);
   * console.log(result.toolCalls);
   * console.log(result.usage);
   *
   * // With custom options
   * const result2 = await agent.generate({
   *   prompt: 'Help me',
   *   options: { userId: '123', context: 'work' },
   * });
   * ```
   *
   * @see {@link GenerateTextResult} for result details
   * @see {@link stream} for streaming alternative
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams an output from the agent (streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   *
   * @returns A promise that resolves to `StreamTextResult<TOOLS, OUTPUT>` containing:
   *          - `textStream`: Async iterable of text chunks
   *          - `fullStream`: Async iterable of all events (text, tool calls, etc.)
   *          - `toUIMessageStream()`: Convert to UI message stream
   *          - Various promise properties for final results
   *
   * @remarks
   * This method streams the agent's output in real-time, allowing you to display
   * results as they are generated. This provides a better user experience for
   * long-running operations.
   *
   * The stream includes text deltas, tool calls, tool results, and other events
   * as they occur during agent execution.
   *
   * @example
   * ```typescript
   * // Stream text chunks
   * const result = await agent.stream({
   *   prompt: 'Write a story about a robot',
   * });
   *
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Stream all events
   * for await (const event of result.fullStream) {
   *   switch (event.type) {
   *     case 'text-delta':
   *       process.stdout.write(event.textDelta);
   *       break;
   *     case 'tool-call':
   *       console.log('Tool called:', event.toolName);
   *       break;
   *     case 'tool-result':
   *       console.log('Tool result:', event.result);
   *       break;
   *   }
   * }
   *
   * // Convert to UI message stream
   * const uiStream = result.toUIMessageStream();
   * for await (const message of uiStream) {
   *   console.log(message);
   * }
   * ```
   *
   * @see {@link StreamTextResult} for result details
   * @see {@link generate} for non-streaming alternative
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
