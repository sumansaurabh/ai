/**
 * @fileoverview
 * Core Agent interface and types for the AI SDK agent system.
 *
 * This module defines the fundamental contract that all agents must implement,
 * providing a unified interface for generating and streaming AI responses with tool support.
 *
 * @module agent
 *
 * @example Basic agent usage
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool, calculatorTool },
 * });
 *
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather like?'
 * });
 *
 * // Stream a response
 * const stream = await agent.stream({
 *   messages: [{ role: 'user', content: 'Calculate 2+2' }]
 * });
 * ```
 */

import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Parameters for calling an agent's generate or stream methods.
 *
 * Supports either a text prompt or a list of messages, but not both.
 * Optionally includes custom call options defined by the agent.
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent (use `never` if no options)
 *
 * @example Using a text prompt
 * ```typescript
 * agent.generate({ prompt: 'Hello, how are you?' });
 * ```
 *
 * @example Using messages
 * ```typescript
 * agent.generate({
 *   messages: [
 *     { role: 'user', content: 'What is 2+2?' },
 *     { role: 'assistant', content: '4' },
 *     { role: 'user', content: 'What about 3+3?' }
 *   ]
 * });
 * ```
 *
 * @example With custom options
 * ```typescript
 * type MyOptions = { temperature: number };
 * agent.generate({
 *   prompt: 'Hello',
 *   options: { temperature: 0.7 }
 * });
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
 * An Agent receives a prompt (text or messages) and generates or streams an output
 * that consists of steps, tool calls, data parts, etc.
 *
 * You can implement your own Agent by implementing the `Agent` interface,
 * or use the `ToolLoopAgent` class.
 */
export interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> {
  /**
   * The specification version of the agent interface. This will enable
   * us to evolve the agent interface and retain backwards compatibility.
   */
  readonly version: 'agent-v1';

  /**
   * The id of the agent.
   */
  readonly id: string | undefined;

  /**
   * The tools that the agent can use.
   */
  readonly tools: TOOLS;

  /**
   * Generates an output from the agent (non-streaming).
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams an output from the agent (streaming).
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
