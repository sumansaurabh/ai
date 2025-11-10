/**
 * Tool Loop Agent Module
 *
 * This module provides the ToolLoopAgent class, which implements an agentic pattern
 * where the LLM can call tools in a loop until a task is completed or a stop condition is met.
 *
 * @module tool-loop-agent
 */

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
 * Tool Loop Agent
 *
 * A tool loop agent is an agent that runs tools in a loop to accomplish tasks.
 * In each step, it calls the LLM, and if there are tool calls in the response,
 * it executes those tools and calls the LLM again in a new step with the tool results.
 *
 * This creates an agentic loop where the LLM can:
 * 1. Analyze the user's request
 * 2. Decide which tools to call
 * 3. Execute the tools
 * 4. Reason about the results
 * 5. Repeat until the task is complete
 *
 * @template CALL_OPTIONS - Optional call-specific options type (use `never` if not needed)
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 *
 * @remarks
 * The loop continues until one of the following conditions is met:
 * - The LLM returns a finish reason other than 'tool-calls' (e.g., 'stop', 'length')
 * - A tool that is invoked does not have an execute function
 * - A tool call needs user approval (approval tools)
 * - A stop condition is met (default: stepCountIs(20) to prevent infinite loops)
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent that can search and analyze data
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful research assistant.',
 *   tools: {
 *     search: {
 *       description: 'Search the web for information',
 *       parameters: z.object({
 *         query: z.string().describe('The search query'),
 *       }),
 *       execute: async ({ query }) => {
 *         // Perform web search
 *         return { results: [...] };
 *       },
 *     },
 *     analyze: {
 *       description: 'Analyze data and extract insights',
 *       parameters: z.object({
 *         data: z.array(z.any()),
 *       }),
 *       execute: async ({ data }) => {
 *         // Analyze the data
 *         return { insights: [...] };
 *       },
 *     },
 *   },
 *   onStepFinish: ({ stepResult }) => {
 *     console.log(`Step completed: ${stepResult.text}`);
 *   },
 * });
 *
 * // The agent will automatically loop through tool calls
 * const result = await agent.generate({
 *   prompt: 'Research the latest AI developments and provide insights',
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Agent with custom stop conditions
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   stopWhen: [
 *     stepCountIs(10), // Stop after 10 steps
 *     (step) => step.usage.totalTokens > 10000, // Stop if token limit exceeded
 *   ],
 * });
 * ```
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  /**
   * The specification version of the agent interface.
   * @internal
   */
  readonly version = 'agent-v1';

  /**
   * The internal settings for the tool loop agent.
   * @private
   */
  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param settings - Configuration options for the agent including model, tools, and behavior
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   instructions: 'You are a helpful assistant.',
   *   tools: {
   *     calculator: {
   *       description: 'Perform calculations',
   *       parameters: z.object({
   *         expression: z.string(),
   *       }),
   *       execute: async ({ expression }) => {
   *         return eval(expression);
   *       },
   *     },
   *   },
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * The unique identifier of the agent.
   *
   * @remarks
   * Returns the ID specified in the agent settings, or undefined if not set.
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * The set of tools that the agent can use during execution.
   *
   * @remarks
   * Returns the tools configuration from the agent settings.
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the call arguments for generateText or streamText.
   *
   * This internal method:
   * 1. Merges the agent settings with call-specific options
   * 2. Sets default stop condition (20 steps) if not specified
   * 3. Calls the optional prepareCall callback for custom preprocessing
   * 4. Transforms instructions into system messages
   *
   * @param options - The call parameters from generate() or stream()
   * @returns Prepared arguments ready for generateText/streamText
   * @private
   */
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
   * Runs the agent in a tool loop, executing tools as needed until completion
   * or a stop condition is met. Returns the complete result including all steps.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to the complete generation result
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is 25 * 17 + 8?',
   * });
   *
   * console.log(result.text); // Final answer
   * console.log(result.steps.length); // Number of tool loop iterations
   * console.log(result.toolCalls); // All tool calls made during execution
   * ```
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams an output from the agent (streaming mode).
   *
   * Runs the agent in a tool loop with real-time streaming of the response.
   * Tool calls and results are included in the stream as they occur.
   *
   * @param options - The call parameters including prompt/messages and optional call-specific options
   * @returns A promise that resolves to a stream result with async iterators
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   prompt: 'Research and summarize recent AI news',
   * });
   *
   * // Stream text as it's generated
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or convert to UI message stream for frontend
   * const uiStream = result.toUIMessageStream();
   * ```
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
