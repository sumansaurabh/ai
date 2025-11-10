import { generateText } from '../generate-text/generate-text';
import { GenerateTextResult } from '../generate-text/generate-text-result';
import { Output } from '../generate-text/output';
import { stepCountIs } from '../generate-text/stop-condition';
import { streamText } from '../generate-text/stream-text';
import { StreamTextResult } from '../generate-text/stream-text-result';
import { ToolSet } from '../generate-text/tool-set';
import { Prompt } from '../prompt';
import { Agent, AgentCallParameters } from './agent';
import { ToolLoopAgentSettings } from './tool-loop-agent-settings';

/**
 * A tool loop agent is an agent that runs tools in a loop. In each step,
 * it calls the LLM, and if there are tool calls, it executes the tools
 * and calls the LLM again in a new step with the tool results.
 *
 * The loop continues until:
 * - A finish reasoning other than tool-calls is returned, or
 * - A tool that is invoked does not have an execute function, or
 * - A tool call needs approval, or
 * - A stop condition is met (default stop condition is stepCountIs(20))
 *
 * @template CALL_OPTIONS - The type of call-specific options that can be passed to the agent
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The type of structured output the agent can generate
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get the weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       },
 *     },
 *   },
 *   instructions: 'You are a helpful weather assistant.',
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?',
 * });
 * ```
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  readonly version = 'agent-v1';

  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * The id of the agent.
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * The tools that the agent can use.
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  private async prepareCall(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<
    Omit<
      ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>,
      'prepareCall' | 'instructions'
    > &
      Prompt
  > {
    const baseCallArgs = {
      ...this.settings,
      stopWhen: this.settings.stopWhen ?? stepCountIs(20),
      ...options,
    };

    const preparedCallArgs =
      (await this.settings.prepareCall?.(baseCallArgs)) ?? baseCallArgs;

    const { instructions, messages, prompt, ...callArgs } = preparedCallArgs;

    return {
      ...callArgs,

      // restore prompt types
      ...({ system: instructions, messages, prompt } as Prompt),
    };
  }

  /**
   * Generates an output from the agent (non-streaming).
   *
   * This method runs the agent's tool loop until completion and returns the final result.
   * The agent will execute tools as needed and continue until a stop condition is met.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to the complete generation result including text, tool calls, and usage information
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is the weather in San Francisco?',
   * });
   * console.log(result.text);
   * console.log(result.toolCalls);
   * console.log(result.usage);
   * ```
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams an output from the agent (streaming).
   *
   * This method runs the agent's tool loop and streams the results in real-time.
   * You can consume the stream to display progress to users as the agent works.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to a stream result with various stream types (text, full, etc.)
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   prompt: 'Tell me about the weather in multiple cities',
   * });
   *
   * // Stream text chunks
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   * ```
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
