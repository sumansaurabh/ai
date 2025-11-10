import { ModelMessage } from '@ai-sdk/provider-utils';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Parameters for calling an agent's generate or stream methods.
 *
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 *
 * @remarks
 * This type enforces that either `prompt` or `messages` must be provided, but not both.
 * If `CALL_OPTIONS` is not `never`, an `options` property of that type is required.
 *
 * @example
 * ```typescript
 * // With no custom options
 * const params: AgentCallParameters<never> = {
 *   prompt: "Hello, world!"
 * };
 *
 * // With custom options
 * type MyOptions = { temperature: number };
 * const params: AgentCallParameters<MyOptions> = {
 *   messages: [{ role: 'user', content: 'Hello' }],
 *   options: { temperature: 0.7 }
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
 * Core interface for AI agents that can generate or stream responses.
 *
 * An Agent receives a prompt (text or messages) and generates or streams an output
 * that consists of steps, tool calls, data parts, etc.
 *
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @template TOOLS - The set of tools available to the agent. Defaults to an empty object.
 * @template OUTPUT - The output schema type for structured outputs. Use `never` if no structured output is needed.
 *
 * @remarks
 * You can implement your own Agent by implementing the `Agent` interface,
 * or use the `ToolLoopAgent` class for a standard tool-calling loop implementation.
 *
 * The agent interface is versioned to maintain backwards compatibility as it evolves.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with tools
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
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 *
 * // Stream a response
 * const stream = await agent.stream({
 *   messages: [{ role: 'user', content: 'Tell me about the weather' }]
 * });
 * ```
 *
 * @see {@link ToolLoopAgent} for the standard implementation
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
   * Currently set to 'agent-v1'. Future versions may introduce new capabilities
   * while maintaining backwards compatibility with v1 agents.
   */
  readonly version: 'agent-v1';

  /**
   * The unique identifier of the agent.
   *
   * @remarks
   * This can be used for logging, telemetry, or distinguishing between multiple agents.
   * Returns `undefined` if no ID was provided during agent creation.
   */
  readonly id: string | undefined;

  /**
   * The tools that the agent can use during execution.
   *
   * @remarks
   * Tools are functions that the agent can call to perform actions or retrieve information.
   * Each tool has a name, description, parameter schema, and an execute function.
   */
  readonly tools: TOOLS;

  /**
   * Generates an output from the agent (non-streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise that resolves to the complete generation result
   *
   * @remarks
   * This method runs the agent to completion and returns the full result including
   * all steps, tool calls, and the final response. Use this when you need the complete
   * result before proceeding.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'Calculate 2 + 2'
   * });
   *
   * console.log(result.text); // The final text response
   * console.log(result.steps); // All intermediate steps
   * console.log(result.toolCalls); // All tool calls made
   * ```
   */
  generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;

  /**
   * Streams an output from the agent (streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise that resolves to a streaming result
   *
   * @remarks
   * This method runs the agent and streams the output as it's generated. Use this when
   * you want to display results progressively to users or process output incrementally.
   *
   * The stream includes text deltas, tool calls, and step completions as they occur.
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   prompt: 'Write a story'
   * });
   *
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   * ```
   */
  stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
