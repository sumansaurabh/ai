/**
 * @fileoverview Core agent interface and types for the AI SDK.
 *
 * This module defines the fundamental Agent interface that enables autonomous AI
 * interactions through iterative tool calling and decision making. Agents can
 * process prompts, execute tools, and generate outputs in both streaming and
 * non-streaming modes.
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
 * This type enforces that either `prompt` or `messages` must be provided (but not both),
 * and optionally includes call-specific options based on the agent's configuration.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation. Use `never` for agents without custom options.
 *
 * @example
 * ```typescript
 * // Agent without custom options
 * const params: AgentCallParameters<never> = {
 *   prompt: "What is the weather today?"
 * };
 *
 * // Agent with custom options
 * type MyOptions = { temperature: number };
 * const paramsWithOptions: AgentCallParameters<MyOptions> = {
 *   prompt: "Generate a story",
 *   options: { temperature: 0.8 }
 * };
 *
 * // Using messages instead of prompt
 * const paramsWithMessages: AgentCallParameters<never> = {
 *   messages: [
 *     { role: 'user', content: 'Hello!' },
 *     { role: 'assistant', content: 'Hi there!' },
 *     { role: 'user', content: 'How are you?' }
 *   ]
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
 * Core Agent interface for autonomous AI interactions.
 *
 * An Agent receives a prompt (text or messages) and generates or streams an output
 * that consists of steps, tool calls, data parts, and structured results. Agents
 * autonomously decide when to call tools, how to process their results, and when
 * to complete the interaction.
 *
 * You can implement your own Agent by implementing the `Agent` interface,
 * or use the built-in `ToolLoopAgent` class for standard tool-calling workflows.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation. Use `never` for agents without custom options.
 * @typeParam TOOLS - The set of tools available to the agent for execution.
 * @typeParam OUTPUT - The structured output schema for the agent's responses.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with tools
 * const weatherAgent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful weather assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         // Call weather API
 *         return { temperature: 72, condition: 'sunny' };
 *       },
 *     },
 *   },
 * });
 *
 * // Generate a response (non-streaming)
 * const result = await weatherAgent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 * console.log(result.text);
 *
 * // Stream a response
 * const stream = await weatherAgent.stream({
 *   prompt: 'What is the weather in New York?'
 * });
 * for await (const chunk of stream.textStream) {
 *   process.stdout.write(chunk);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Custom agent implementation
 * class MyCustomAgent implements Agent {
 *   readonly version = 'agent-v1' as const;
 *   readonly id = 'my-custom-agent';
 *   readonly tools = {};
 *
 *   async generate(options) {
 *     // Custom generation logic
 *     return customGenerateLogic(options);
 *   }
 *
 *   async stream(options) {
 *     // Custom streaming logic
 *     return customStreamLogic(options);
 *   }
 * }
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
   * Currently, only 'agent-v1' is supported.
   */
  readonly version: 'agent-v1';

  /**
   * The unique identifier of the agent.
   *
   * This can be used for tracking, logging, and debugging purposes.
   * If not provided, the agent operates without an explicit identifier.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   id: 'weather-assistant-v1',
   *   model: openai('gpt-4'),
   *   // ... other settings
   * });
   * console.log(agent.id); // 'weather-assistant-v1'
   * ```
   */
  readonly id: string | undefined;

  /**
   * The set of tools that the agent can use during execution.
   *
   * Tools are functions that the agent can call to perform actions or retrieve
   * information. Each tool has a description, parameters schema, and execution function.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     calculate: {
   *       description: 'Perform a calculation',
   *       parameters: z.object({
   *         expression: z.string(),
   *       }),
   *       execute: async ({ expression }) => eval(expression),
   *     },
   *   },
   * });
   *
   * // Access tools
   * console.log(Object.keys(agent.tools)); // ['calculate']
   * ```
   */
  readonly tools: TOOLS;

  /**
   * Generates an output from the agent (non-streaming).
   *
   * This method processes the input prompt, executes any necessary tool calls,
   * and returns a complete result once all processing is finished. Use this
   * when you need the full response before proceeding.
   *
   * @param options - The parameters for the agent call, including prompt/messages and any custom options.
   * @returns A promise that resolves to the complete generation result.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is 2 + 2?'
   * });
   *
   * console.log(result.text); // The agent's response
   * console.log(result.toolCalls); // Any tools that were called
   * console.log(result.steps); // All intermediate steps
   * ```
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams an output from the agent (streaming).
   *
   * This method processes the input prompt and returns a stream that emits
   * chunks of the response as they become available. Use this for real-time
   * user experiences where you want to display results progressively.
   *
   * @param options - The parameters for the agent call, including prompt/messages and any custom options.
   * @returns A promise that resolves to a streaming result object.
   *
   * @example
   * ```typescript
   * const stream = await agent.stream({
   *   prompt: 'Write a story about a robot'
   * });
   *
   * // Stream text chunks
   * for await (const chunk of stream.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or access the full stream
   * for await (const part of stream.fullStream) {
   *   if (part.type === 'text-delta') {
   *     console.log('Text:', part.textDelta);
   *   } else if (part.type === 'tool-call') {
   *     console.log('Tool call:', part.toolName);
   *   }
   * }
   * ```
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
