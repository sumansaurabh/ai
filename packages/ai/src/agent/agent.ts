/**
 * @fileoverview
 * Agent interface and types for the AI SDK Agent framework.
 *
 * This module provides the core Agent interface that defines the contract for
 * implementing AI agents. Agents are autonomous entities that can receive prompts
 * or messages, process them using language models, and generate outputs that may
 * include tool calls, structured data, and multi-step reasoning.
 *
 * @module agent/agent
 */

import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Parameters for calling an agent's generate or stream method.
 *
 * This type ensures that either `prompt` or `messages` is provided (but not both),
 * and optionally includes call-specific options if the agent supports them.
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent call. Use `never` if no custom options are needed.
 *
 * @example
 * ```typescript
 * // Agent without custom options
 * const params: AgentCallParameters<never> = {
 *   prompt: "What is the weather like?"
 * };
 *
 * // Agent with custom options
 * type MyOptions = { userId: string; sessionId: string };
 * const params: AgentCallParameters<MyOptions> = {
 *   messages: [{ role: 'user', content: 'Hello' }],
 *   options: { userId: '123', sessionId: 'abc' }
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
 * Core interface for AI agents in the AI SDK.
 *
 * An Agent is an autonomous entity that receives prompts (text or messages) and generates
 * outputs through interactions with language models. Agents can execute tools, maintain
 * multi-step reasoning loops, and produce structured outputs.
 *
 * The Agent interface is designed to be flexible and extensible, supporting both
 * streaming and non-streaming modes of operation. You can implement custom agents
 * by implementing this interface, or use the built-in {@link ToolLoopAgent} class.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Defaults to an empty set.
 * @typeParam OUTPUT - The type of structured output the agent can generate. Use `never` if no structured output is needed.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     weather: {
 *       description: 'Get the weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         // Fetch weather data
 *         return { temperature: 72, condition: 'sunny' };
 *       },
 *     },
 *   },
 * });
 *
 * // Generate a response (non-streaming)
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 *
 * // Stream a response
 * const streamResult = await agent.stream({
 *   messages: [
 *     { role: 'user', content: 'Tell me about the weather' }
 *   ]
 * });
 * ```
 *
 * @see {@link ToolLoopAgent} for the built-in agent implementation
 * @see {@link AgentCallParameters} for the parameters accepted by generate and stream methods
 */
export interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> {
  /**
   * The specification version of the agent interface.
   *
   * This version identifier enables the SDK to evolve the agent interface
   * while maintaining backwards compatibility with existing agent implementations.
   *
   * @remarks
   * Currently only 'agent-v1' is supported. Future versions may introduce
   * new capabilities or breaking changes in a controlled manner.
   */
  readonly version: 'agent-v1';

  /**
   * The unique identifier of the agent.
   *
   * This optional ID can be used to distinguish between different agent instances,
   * for logging, telemetry, or debugging purposes.
   *
   * @remarks
   * The ID is undefined if not explicitly set during agent creation.
   */
  readonly id: string | undefined;

  /**
   * The set of tools that the agent can use during execution.
   *
   * Tools are functions that the agent can call to perform specific tasks,
   * such as fetching data, performing calculations, or interacting with external systems.
   *
   * @remarks
   * The tools set is defined at agent creation time and remains constant
   * throughout the agent's lifetime. Each tool must have a description,
   * parameter schema, and optional execute function.
   *
   * @example
   * ```typescript
   * const tools = {
   *   calculator: {
   *     description: 'Perform mathematical calculations',
   *     parameters: z.object({ expression: z.string() }),
   *     execute: async ({ expression }) => eval(expression)
   *   }
   * };
   * ```
   */
  readonly tools: TOOLS;

  /**
   * Generates a complete output from the agent in non-streaming mode.
   *
   * This method processes the input prompt or messages and returns the full result
   * once generation is complete. Use this for synchronous workflows where you need
   * the complete response before proceeding.
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise resolving to the complete generation result with text, tool calls, and usage information
   *
   * @remarks
   * In non-streaming mode, the agent completes all steps (including tool execution loops)
   * before returning. This can take longer than streaming for complex multi-step tasks.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'Calculate 15 * 23 and explain the result',
   *   options: { userId: '123' } // if agent accepts custom options
   * });
   *
   * console.log(result.text); // Final text output
   * console.log(result.steps); // All steps taken by the agent
   * console.log(result.usage); // Token usage information
   * ```
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams output from the agent in real-time.
   *
   * This method processes the input prompt or messages and returns results progressively
   * as they are generated. Use this for responsive user experiences where you want to
   * display results as they become available.
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise resolving to a stream result that can be consumed incrementally
   *
   * @remarks
   * In streaming mode, text chunks, tool calls, and other events are emitted as they occur.
   * This provides better perceived performance and allows for real-time UI updates.
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   messages: [
   *     { role: 'user', content: 'Write a poem about AI' }
   *   ]
   * });
   *
   * // Stream text chunks to the console
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or convert to a UI message stream for React/Next.js
   * const uiStream = result.toUIMessageStream();
   * ```
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
