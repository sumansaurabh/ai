/**
 * @fileoverview Implementation of the ToolLoopAgent class.
 *
 * This module provides the standard implementation of an agent that executes tools
 * in an iterative loop, enabling multi-step reasoning and autonomous task completion
 * through interaction with language models and external tools.
 *
 * The ToolLoopAgent is the primary agent implementation in the AI SDK and handles:
 * - Iterative LLM calls with tool execution
 * - Automatic loop continuation based on tool calls
 * - Stop conditions and step limits
 * - Callbacks for monitoring agent progress
 * - Custom call preparation and templating
 *
 * @module agent/tool-loop-agent
 * @see {@link Agent} for the base interface
 * @see {@link ToolLoopAgentSettings} for configuration options
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 * import { tool } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant.',
 *   tools: {
 *     getWeather: tool({
 *       description: 'Get current weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72, condition: 'sunny' })
 *     })
 *   }
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'What is the weather in SF?'
 * });
 * ```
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
 * Standard agent implementation that executes tools in an iterative loop.
 *
 * A ToolLoopAgent orchestrates multi-step interactions between a language model and
 * external tools. In each step, the agent:
 * 1. Calls the LLM with the current conversation state
 * 2. Executes any tool calls requested by the LLM
 * 3. Adds tool results back to the conversation
 * 4. Continues to the next step if needed
 *
 * The loop continues until one of these conditions is met:
 * - The LLM returns a finish reason other than 'tool-calls'
 * - A tool is invoked that doesn't have an execute function
 * - A tool call requires user approval
 * - A stop condition is satisfied (default: stepCountIs(20))
 *
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` for no options.
 * @template TOOLS - A ToolSet defining available tools. Defaults to empty object.
 * @template OUTPUT - Output schema type for structured generation. Use `never` for no schema.
 *
 * @implements {Agent<CALL_OPTIONS, TOOLS, OUTPUT>}
 *
 * @example
 * ```typescript
 * // Basic usage with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     calculator: tool({
 *       description: 'Perform calculations',
 *       parameters: z.object({
 *         expression: z.string()
 *       }),
 *       execute: async ({ expression }) => eval(expression)
 *     })
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With custom stop condition and callbacks
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   stopWhen: stepCountIs(10),
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber} completed`);
 *   },
 *   onFinish: async (result) => {
 *     console.log(`Agent finished after ${result.steps.length} steps`);
 *   }
 * });
 * ```
 *
 * @see {@link ToolLoopAgentSettings} for all configuration options
 * @see {@link Agent} for the base interface
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  readonly version = 'agent-v1';

  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param {ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>} settings - Configuration for the agent
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4-turbo'),
   *   instructions: 'You are a helpful assistant',
   *   tools: { /* ... */ }
   * });
   * ```
   */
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
   * Prepares the call parameters by merging settings with call options.
   *
   * This internal method handles:
   * - Merging base settings with call-specific options
   * - Applying default stop condition if not provided
   * - Invoking custom prepareCall hook if configured
   * - Converting instructions to system prompt format
   *
   * @private
   * @param {AgentCallParameters<CALL_OPTIONS>} options - The call parameters
   * @returns {Promise} Prepared parameters for generateText or streamText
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
