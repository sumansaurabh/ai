/**
 * @fileoverview Core agent interface and types for the AI SDK.
 *
 * This module defines the fundamental Agent interface that enables creation of AI agents
 * capable of processing prompts and generating responses through LLM interactions.
 * Agents can operate in both streaming and non-streaming modes, support tool calling,
 * and can be customized with various options.
 *
 * @module agent/agent
 * @see {@link ToolLoopAgent} for the default implementation
 *
 * @example
 * ```typescript
 * // Creating a custom agent
 * const myAgent: Agent = {
 *   version: 'agent-v1',
 *   id: 'my-agent',
 *   tools: { myTool: tool(...) },
 *   async generate({ prompt }) {
 *     // Implementation
 *   },
 *   async stream({ prompt }) {
 *     // Implementation
 *   }
 * };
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
 * This type ensures that either a `prompt` or `messages` is provided (but not both),
 * and optionally includes call-specific options for customizing agent behavior.
 *
 * @template CALL_OPTIONS - Custom options type for the agent call. Use `never` if no options are needed.
 *
 * @property {CALL_OPTIONS} [options] - Optional call-specific options
 * @property {string | Array<ModelMessage>} [prompt] - A text prompt or array of messages
 * @property {Array<ModelMessage>} [messages] - Alternative to prompt, an array of messages
 *
 * @example
 * ```typescript
 * // With prompt
 * const params: AgentCallParameters<never> = {
 *   prompt: "What is the weather today?"
 * };
 *
 * // With messages
 * const params: AgentCallParameters<never> = {
 *   messages: [
 *     { role: 'user', content: 'Hello' },
 *     { role: 'assistant', content: 'Hi there!' }
 *   ]
 * };
 *
 * // With custom options
 * type MyOptions = { temperature: number };
 * const params: AgentCallParameters<MyOptions> = {
 *   prompt: "Tell me a story",
 *   options: { temperature: 0.8 }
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
 * Core interface for AI agents in the Vercel AI SDK.
 *
 * An Agent is an abstraction that receives prompts (text or messages) and generates
 * responses through interactions with a language model. Agents can execute tools,
 * handle multi-step reasoning, and stream or generate complete responses.
 *
 * The Agent interface provides a versioned contract that ensures backwards compatibility
 * as the SDK evolves. This allows different agent implementations to work seamlessly
 * together while maintaining consistent behavior.
 *
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` for no options.
 * @template TOOLS - A ToolSet defining available tools for the agent. Defaults to empty object.
 * @template OUTPUT - Output schema type for structured generation. Use `never` for no schema.
 *
 * @property {string} version - Interface version identifier ('agent-v1')
 * @property {string | undefined} id - Optional unique identifier for the agent
 * @property {TOOLS} tools - Tools available to the agent for execution
 * @property {function} generate - Non-streaming method to generate complete responses
 * @property {function} stream - Streaming method to generate responses incrementally
 *
 * @remarks
 * You can implement custom agents by implementing this interface, or use the
 * built-in {@link ToolLoopAgent} class which provides a standard tool-calling loop
 * implementation.
 *
 * @example
 * ```typescript
 * // Using the built-in ToolLoopAgent
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     getWeather: tool({
 *       description: 'Get weather for a location',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       }
 *     })
 *   }
 * });
 *
 * // Generate response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 *
 * // Stream response
 * const stream = await agent.stream({
 *   prompt: 'Tell me about the weather'
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Implementing a custom agent
 * class MyCustomAgent implements Agent {
 *   readonly version = 'agent-v1';
 *   readonly id = 'custom-agent';
 *   readonly tools = {};
 *
 *   async generate({ prompt }) {
 *     // Custom generation logic
 *     return generateText({ model, prompt });
 *   }
 *
 *   async stream({ prompt }) {
 *     // Custom streaming logic
 *     return streamText({ model, prompt });
 *   }
 * }
 * ```
 *
 * @see {@link ToolLoopAgent} for the standard implementation
 * @see {@link AgentCallParameters} for call parameter types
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
