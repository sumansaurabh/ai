/**
 * @fileoverview
 * ToolLoopAgent - A powerful agent implementation that executes tools in an iterative loop.
 *
 * This module provides the core ToolLoopAgent class, which implements the Agent interface
 * to create autonomous agents that can make decisions, call tools, and iterate until
 * a task is complete.
 *
 * @module tool-loop-agent
 *
 * @example Basic ToolLoopAgent setup
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     weather: {
 *       description: 'Get the weather in a location',
 *       parameters: z.object({
 *         location: z.string().describe('The city and state'),
 *       }),
 *       execute: async ({ location }) => {
 *         return `The weather in ${location} is sunny`;
 *       },
 *     },
 *   },
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'What is the weather like in San Francisco?'
 * });
 * ```
 *
 * @example With custom stop conditions
 * ```typescript
 * import { stepCountIs, responseIncludesText } from 'ai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   stopWhen: [
 *     stepCountIs(10), // Stop after 10 steps
 *     responseIncludesText('DONE'), // Or when response includes "DONE"
 *   ],
 * });
 * ```
 *
 * @example With callbacks
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (stepResult) => {
 *     console.log(`Step ${stepResult.stepNumber} completed`);
 *     console.log(`Tool calls: ${stepResult.toolCalls.length}`);
 *   },
 *   onFinish: async (result) => {
 *     console.log(`Total steps: ${result.steps.length}`);
 *     console.log(`Total usage: ${result.totalUsage}`);
 *   },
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
 * A tool loop agent is an agent that runs tools in an iterative loop pattern.
 *
 * In each step, the agent:
 * 1. Calls the language model with the current conversation state
 * 2. If the model returns tool calls, executes them
 * 3. Adds the tool results to the conversation
 * 4. Calls the model again with the updated state
 * 5. Repeats until a stop condition is met
 *
 * The loop continues until one of these conditions is met:
 * - A finish reasoning other than tool-calls is returned (e.g., 'stop', 'length')
 * - A tool that is invoked does not have an execute function
 * - A tool call needs approval (when using tool approval features)
 * - A stop condition is met (default: stepCountIs(20))
 *
 * This pattern enables autonomous agents that can break down complex tasks,
 * use multiple tools in sequence, and iterate until they have enough information
 * to provide a complete response.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent calls (use `never` if none)
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema (use `never` if no structured output)
 *
 * @example Multi-step tool usage
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     searchWeb: searchTool,
 *     readUrl: readTool,
 *     saveNote: saveTool,
 *   },
 * });
 *
 * // The agent will autonomously:
 * // 1. Search the web
 * // 2. Read relevant URLs
 * // 3. Save findings to notes
 * const result = await agent.generate({
 *   prompt: 'Research the latest AI developments and save key findings'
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

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param settings - Configuration settings for the agent including model, tools, and behavior
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: { weatherTool },
   *   stopWhen: stepCountIs(15),
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * The id of the agent.
   *
   * Used to identify this agent instance in telemetry and debugging.
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * The tools that the agent can use.
   *
   * Returns the complete set of tools configured for this agent.
   * The agent will be able to call any of these tools during execution.
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the call parameters for generateText or streamText.
   *
   * This internal method:
   * - Merges base settings with call-specific options
   * - Sets default stop condition (stepCountIs(20))
   * - Invokes the optional prepareCall hook for custom parameter transformation
   * - Separates prompt-related parameters from other settings
   *
   * @param options - The call parameters passed to generate() or stream()
   * @returns Prepared settings ready for generateText/streamText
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
   * Generates a complete output from the agent (non-streaming).
   *
   * This method executes the agent's tool loop until completion and returns
   * the final result with all steps, tool calls, and generated text.
   *
   * Use this method when:
   * - You need the complete result before processing
   * - You want to work with the full step history
   * - Streaming is not required
   *
   * @param options - The call parameters including prompt or messages
   * @returns A promise that resolves to the complete generation result
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is the weather in Tokyo?'
   * });
   *
   * console.log(result.text); // Final response text
   * console.log(result.steps.length); // Number of steps taken
   * console.log(result.toolCalls); // All tool calls made
   * ```
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams output from the agent as it is generated (streaming).
   *
   * This method executes the agent's tool loop and returns a stream that
   * emits chunks of text, tool calls, and other events as they occur.
   *
   * Use this method when:
   * - You want to display results as they're generated
   * - You need real-time updates for better UX
   * - You're building interactive applications
   *
   * @param options - The call parameters including prompt or messages
   * @returns A promise that resolves to a streaming result
   *
   * @example
   * ```typescript
   * const stream = await agent.stream({
   *   prompt: 'Write a story about space'
   * });
   *
   * // Stream text to console
   * for await (const chunk of stream.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or convert to UI message stream
   * const uiStream = stream.toUIMessageStream();
   * ```
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
