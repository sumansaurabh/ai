/**
 * @file agent.ts
 * @description Core agent interface and type definitions for the AI SDK agent system.
 *
 * This file defines the fundamental Agent interface that all agents must implement,
 * along with the parameter types for agent invocations. Agents are autonomous entities
 * that can receive prompts (text or messages) and generate outputs through multiple
 * steps, potentially using tools and generating structured data.
 *
 * Key concepts:
 * - Agent: An entity that processes prompts and generates responses
 * - AgentCallParameters: Type-safe parameters for agent invocations
 * - Version compatibility: Uses 'agent-v1' specification for backwards compatibility
 *
 * @module agent
 */

import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Type-safe parameters for agent invocation calls.
 *
 * This type ensures that:
 * 1. Call options are properly typed and required when CALL_OPTIONS is not 'never'
 * 2. Either 'prompt' OR 'messages' can be provided, but not both
 *
 * @template CALL_OPTIONS - Custom options type for the agent call. Use 'never' if no options are needed.
 *
 * @example
 * ```typescript
 * // Agent with no custom options
 * type SimpleParams = AgentCallParameters<never>;
 * const params1: SimpleParams = { prompt: "Hello" };
 *
 * // Agent with custom options
 * type CustomParams = AgentCallParameters<{ temperature: number }>;
 * const params2: CustomParams = {
 *   options: { temperature: 0.7 },
 *   prompt: "Hello"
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
 * Core Agent interface that defines the contract for all agent implementations.
 *
 * An Agent is an autonomous entity that receives a prompt (text or messages) and generates
 * or streams an output consisting of multiple steps, tool calls, structured data, and more.
 * Agents provide a higher-level abstraction over language models by handling multi-step
 * reasoning, tool execution, and complex workflows.
 *
 * Architecture:
 * - Agents work with prompts (text strings or message arrays)
 * - They can use tools to interact with external systems
 * - They support both streaming and non-streaming execution modes
 * - They can generate structured outputs based on schemas
 *
 * Implementations:
 * - You can implement your own custom Agent by implementing this interface
 * - The SDK provides `ToolLoopAgent` as a ready-to-use implementation
 *
 * @template CALL_OPTIONS - Custom options type for agent calls (use 'never' if not needed)
 * @template TOOLS - The set of tools available to the agent (must extend ToolSet)
 * @template OUTPUT - The structured output schema type (must extend Output)
 *
 * @example
 * ```typescript
 * import { Agent, ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Using the built-in ToolLoopAgent
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     weather: {
 *       description: 'Get weather information',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       }
 *     }
 *   }
 * });
 *
 * // Generate output
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 *
 * // Stream output
 * const stream = await agent.stream({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 * ```
 *
 * @see {@link ToolLoopAgent} for the default implementation
 * @see {@link AgentCallParameters} for invocation parameters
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
