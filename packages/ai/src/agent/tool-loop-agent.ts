/**
 * @file tool-loop-agent.ts
 * @description Implementation of a tool-loop based agent that executes tools iteratively.
 *
 * This file contains the ToolLoopAgent class, which is the default agent implementation
 * in the AI SDK. It operates by repeatedly calling the language model and executing
 * any tools the model invokes, creating a feedback loop that enables complex multi-step
 * reasoning and task execution.
 *
 * The tool loop pattern is fundamental to agentic AI systems, allowing models to:
 * - Break down complex tasks into multiple steps
 * - Gather information through tool calls
 * - Process tool results and make further decisions
 * - Continue until the task is complete or a stop condition is met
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
 * A tool loop agent that executes tools in an iterative feedback loop.
 *
 * The ToolLoopAgent is the default Agent implementation in the AI SDK. It operates by:
 * 1. Calling the language model with the current prompt/messages
 * 2. If the model returns tool calls, executing those tools
 * 3. Adding the tool results to the conversation history
 * 4. Repeating steps 1-3 until completion
 *
 * Loop Termination:
 * The agent loop continues until one of the following conditions is met:
 * - The model returns a finish reason other than 'tool-calls' (e.g., 'stop', 'length')
 * - A tool is invoked but doesn't have an execute function (manual tool execution needed)
 * - A tool call requires user approval (tool.requiresApproval is true)
 * - A stop condition is met (default: stepCountIs(20) - maximum 20 steps)
 *
 * Key Features:
 * - Automatic tool execution and result handling
 * - Configurable stop conditions to prevent infinite loops
 * - Step-by-step callbacks for monitoring progress
 * - Support for both streaming and non-streaming modes
 * - Structured output generation
 * - Tool approval workflows
 *
 * @template CALL_OPTIONS - Custom options type for agent calls (use 'never' if not needed)
 * @template TOOLS - The set of tools available to the agent (must extend ToolSet)
 * @template OUTPUT - The structured output schema type (must extend Output)
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create a simple agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a city',
 *       parameters: z.object({
 *         city: z.string().describe('The city name')
 *       }),
 *       execute: async ({ city }) => {
 *         // Call weather API
 *         return { temp: 72, condition: 'sunny' };
 *       }
 *     },
 *     search: {
 *       description: 'Search the web',
 *       parameters: z.object({
 *         query: z.string()
 *       }),
 *       execute: async ({ query }) => {
 *         // Call search API
 *         return { results: ['result1', 'result2'] };
 *       }
 *     }
 *   },
 *   // Optional: customize stop condition
 *   stopWhen: stepCountIs(10),
 *   // Optional: monitor each step
 *   onStepFinish: (step) => {
 *     console.log('Step finished:', step);
 *   }
 * });
 *
 * // Use the agent
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco and find recent news about it?'
 * });
 *
 * console.log(result.text);
 * console.log('Total steps:', result.steps.length);
 * ```
 *
 * @example
 * ```typescript
 * // Agent with structured output
 * const researchAgent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   output: z.object({
 *     summary: z.string(),
 *     sources: z.array(z.string()),
 *     confidence: z.number()
 *   })
 * });
 *
 * const result = await researchAgent.generate({
 *   prompt: 'Research the latest AI developments'
 * });
 *
 * console.log(result.output); // Typed as { summary, sources, confidence }
 * ```
 *
 * @see {@link Agent} for the interface this class implements
 * @see {@link ToolLoopAgentSettings} for configuration options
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

  /**
   * Prepares the parameters for the generateText or streamText call.
   *
   * This internal method:
   * 1. Merges the agent settings with the call-specific options
   * 2. Applies the default stop condition if none is specified
   * 3. Calls the optional prepareCall hook for custom parameter transformation
   * 4. Normalizes the prompt format (instructions, messages, prompt)
   *
   * @param options - The call parameters provided by the user
   * @returns The prepared settings ready for generateText/streamText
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
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams an output from the agent (streaming).
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
