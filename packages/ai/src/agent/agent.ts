/**
 * Agent Module
 *
 * This module defines the core Agent interface and types for building AI agents
 * that can generate or stream responses based on prompts and messages.
 *
 * @module agent
 */

import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Parameters for calling an agent's generate or stream methods.
 *
 * This type ensures that either `prompt` or `messages` is provided, but not both.
 * It also conditionally includes an `options` parameter based on the CALL_OPTIONS type.
 *
 * @template CALL_OPTIONS - Optional call-specific options type. Use `never` if no options are needed.
 *
 * @example
 * ```typescript
 * // Agent with no call options
 * const params: AgentCallParameters<never> = {
 *   prompt: "Hello, how are you?"
 * };
 *
 * // Agent with call options
 * const params: AgentCallParameters<{ userId: string }> = {
 *   messages: [...],
 *   options: { userId: "123" }
 * };
 * ```
 */
export type AgentCallParameters<CALL_OPTIONS> = ([CALL_OPTIONS] extends [never]
  ? { options?: never }
  : { options: CALL_OPTIONS }) &
  (
    | {
        /**
         * A prompt. It can be either a text prompt or a list of messages.
         *
         * You can either use `prompt` or `messages` but not both.
         */
        prompt: string | Array<ModelMessage>;

        /**
         * A list of messages.
         *
         * You can either use `prompt` or `messages` but not both.
         */
        messages?: never;
      }
    | {
        /**
         * A list of messages.
         *
         * You can either use `prompt` or `messages` but not both.
         */
        messages: Array<ModelMessage>;

        /**
         * A prompt. It can be either a text prompt or a list of messages.
         *
         * You can either use `prompt` or `messages` but not both.
         */
        prompt?: never;
      }
  );

/**
 * Agent Interface
 *
 * An Agent receives a prompt (text or messages) and generates or streams an output
 * that consists of steps, tool calls, data parts, etc.
 *
 * Agents are the core abstraction for building AI assistants that can:
 * - Process user prompts and conversation history
 * - Execute tools and functions
 * - Generate structured outputs
 * - Stream responses in real-time
 *
 * @template CALL_OPTIONS - Optional call-specific options type (use `never` if not needed)
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 *
 * @remarks
 * You can implement your own Agent by implementing the `Agent` interface,
 * or use the provided `ToolLoopAgent` class for a standard tool-calling agent.
 *
 * @example
 * ```typescript
 * import { Agent, ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     weather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         return `Weather in ${location}: Sunny, 72°F`;
 *       },
 *     },
 *   },
 * });
 *
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?',
 * });
 *
 * // Stream a response
 * const stream = await agent.stream({
 *   messages: [{ role: 'user', content: 'Tell me a story' }],
 * });
 * ```
 */
export interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> {
  /**
   * The specification version of the agent interface. This will enable
   * us to evolve the agent interface and retain backwards compatibility.
   *
   * @remarks
   * This version identifier allows the SDK to support multiple agent
   * interface versions simultaneously while maintaining backwards compatibility.
   */
  readonly version: 'agent-v1';

  /**
   * The unique identifier of the agent.
   *
   * @remarks
   * This ID can be used for logging, debugging, or tracking specific agent instances.
   * It's optional and can be undefined if not explicitly set.
   */
  readonly id: string | undefined;

  /**
   * The set of tools that the agent can use during execution.
   *
   * @remarks
   * Tools enable agents to perform actions like API calls, database queries,
   * calculations, or any other programmatic operations. Each tool must have
   * a description and parameter schema, and optionally an execute function.
   */
  readonly tools: TOOLS;

  /**
   * Generates an output from the agent (non-streaming).
   *
   * This method runs the agent to completion and returns the final result
   * including all steps, tool calls, and the generated text or structured output.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to the complete generation result
   *
   * @remarks
   * Use this method when you need the complete response before continuing.
   * For real-time streaming responses, use the `stream()` method instead.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'Summarize this article: ...',
   * });
   *
   * console.log(result.text);
   * console.log(result.steps); // All execution steps
   * console.log(result.usage); // Token usage information
   * ```
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams an output from the agent (streaming mode).
   *
   * This method runs the agent and streams the response in real-time,
   * allowing you to display partial results as they're generated.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to a stream result with async iterators
   *
   * @remarks
   * Use this method for better user experience when generating long responses,
   * as it allows displaying partial results immediately. The stream includes
   * text chunks, tool calls, and other events as they occur.
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   prompt: 'Write a long story about...',
   * });
   *
   * // Stream text chunks
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or convert to UI message stream
   * const uiStream = result.toUIMessageStream();
   * ```
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
