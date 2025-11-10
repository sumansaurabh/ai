/**
 * @fileoverview
 * ToolLoopAgent - The built-in agent implementation with tool execution loops.
 *
 * This module provides the primary agent implementation that automatically handles
 * tool execution in a loop until completion. The agent orchestrates multi-step
 * reasoning by repeatedly calling the language model, executing requested tools,
 * and feeding results back to the model.
 *
 * @module agent/tool-loop-agent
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
 * Built-in agent implementation that executes tools in an automatic loop.
 *
 * The ToolLoopAgent is the primary agent implementation in the AI SDK. It implements
 * an agentic pattern where the language model can repeatedly call tools and process
 * their results across multiple steps until a task is complete.
 *
 * ## How it works
 *
 * In each step, the agent:
 * 1. Calls the language model with the current conversation state
 * 2. Receives the model's response (which may include tool calls)
 * 3. Executes any requested tools
 * 4. Appends tool results to the conversation
 * 5. Repeats from step 1 if tools were called
 *
 * ## Loop termination
 *
 * The loop continues until one of these conditions is met:
 * - The model returns a finish reason other than `tool-calls` (e.g., `stop`, `length`)
 * - A tool is invoked that does not have an `execute` function
 * - A tool call requires explicit approval (via `requireApproval` option)
 * - A stop condition is satisfied (default: 20 steps via `stepCountIs(20)`)
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Defaults to an empty set.
 * @typeParam OUTPUT - The type of structured output the agent can generate. Use `never` if no structured output is needed.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent with weather and calculation tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant with access to weather and math tools.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get current weather for a location',
 *       parameters: z.object({
 *         location: z.string().describe('City name'),
 *       }),
 *       execute: async ({ location }) => {
 *         // Call weather API
 *         return { temp: 72, condition: 'sunny' };
 *       },
 *     },
 *     calculate: {
 *       description: 'Perform mathematical calculations',
 *       parameters: z.object({
 *         expression: z.string(),
 *       }),
 *       execute: async ({ expression }) => {
 *         return { result: eval(expression) };
 *       },
 *     },
 *   },
 *   stopWhen: stepCountIs(10), // Stop after 10 steps
 *   onStepFinish: async (stepResult) => {
 *     console.log(`Step completed:`, stepResult);
 *   },
 * });
 *
 * // Use the agent
 * const result = await agent.generate({
 *   prompt: 'What is the weather in SF and what is 15 * 23?'
 * });
 *
 * console.log(result.text);
 * console.log(`Completed in ${result.steps.length} steps`);
 * ```
 *
 * @example
 * ```typescript
 * // Agent with custom call options
 * type CallOptions = { userId: string; sessionId: string };
 *
 * const agent = new ToolLoopAgent<CallOptions>({
 *   model: openai('gpt-4-turbo'),
 *   callOptionsSchema: z.object({
 *     userId: z.string(),
 *     sessionId: z.string(),
 *   }),
 *   prepareCall: async (options) => {
 *     // Customize based on call options
 *     const userContext = await getUserContext(options.options.userId);
 *     return {
 *       ...options,
 *       instructions: `User context: ${userContext}`,
 *     };
 *   },
 *   tools: { /* ... */ },
 * });
 *
 * await agent.generate({
 *   prompt: 'Help me with my task',
 *   options: { userId: '123', sessionId: 'abc' }
 * });
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link ToolLoopAgentSettings} for configuration options
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  readonly version = 'agent-v1';

  /**
   * Internal settings containing all configuration for the agent.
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
   *   model: openai('gpt-4-turbo'),
   *   tools: { /* tool definitions */ },
   *   stopWhen: stepCountIs(15)
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * The unique identifier of the agent.
   *
   * @returns The agent ID if set during construction, otherwise undefined
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * The set of tools available to the agent.
   *
   * @returns The tools object with all registered tool definitions
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the final call parameters by applying prepareCall transformations
   * and merging with default settings.
   *
   * This internal method:
   * 1. Merges agent settings with call options
   * 2. Applies default stop condition if not specified
   * 3. Invokes prepareCall hook if provided
   * 4. Transforms instructions to system prompt
   *
   * @param options - The call parameters from generate() or stream()
   * @returns Prepared parameters ready for generateText() or streamText()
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
   * This method runs the tool loop to completion and returns all results at once.
   * It's suitable for scenarios where you need the full response before proceeding.
   *
   * @param options - Call parameters including prompt/messages and optional custom options
   * @returns A promise resolving to the complete generation result
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'Find the weather in Tokyo and calculate 42 * 17'
   * });
   *
   * console.log(result.text);
   * console.log(`Steps taken: ${result.steps.length}`);
   * console.log(`Tokens used: ${result.usage.totalTokens}`);
   * ```
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams output from the agent in real-time.
   *
   * This method runs the tool loop and emits results progressively as they become
   * available. It's ideal for building responsive UIs that update as the agent thinks.
   *
   * @param options - Call parameters including prompt/messages and optional custom options
   * @returns A promise resolving to a stream result
   *
   * @example
   * ```typescript
   * const result = await agent.stream({
   *   messages: [
   *     { role: 'user', content: 'Write a story about AI' }
   *   ]
   * });
   *
   * // Stream to console
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   * ```
   *
   * @example
   * ```typescript
   * // In Next.js App Router
   * export async function POST(req: Request) {
   *   const { messages } = await req.json();
   *   const result = await agent.stream({ messages });
   *   return result.toDataStreamResponse();
   * }
   * ```
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
