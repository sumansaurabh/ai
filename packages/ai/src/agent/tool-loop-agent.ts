/**
 * @fileoverview ToolLoopAgent implementation for autonomous tool-calling workflows.
 *
 * This module provides the ToolLoopAgent class, which implements the Agent interface
 * with an iterative loop that automatically executes tools until completion criteria
 * are met. This is the primary agent implementation for most use cases.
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
 * A tool loop agent that autonomously executes tools in an iterative loop.
 *
 * The ToolLoopAgent is the primary implementation of the Agent interface. In each step,
 * it calls the LLM, and if there are tool calls, it executes the tools and calls the
 * LLM again in a new step with the tool results. This loop continues until a completion
 * condition is met.
 *
 * ## Loop Termination
 *
 * The loop continues until one of the following occurs:
 * - A finish reason other than 'tool-calls' is returned (e.g., 'stop', 'length')
 * - A tool that is invoked does not have an execute function
 * - A tool call requires user approval
 * - A stop condition is met (default: stepCountIs(20))
 *
 * ## Key Features
 *
 * - **Automatic Tool Execution**: Tools are executed automatically without manual intervention
 * - **Multi-step Reasoning**: The agent can chain multiple tool calls across steps
 * - **Configurable Stop Conditions**: Control when the loop terminates
 * - **Step Callbacks**: Monitor each step with `onStepFinish`
 * - **Completion Callbacks**: Execute logic when all steps complete with `onFinish`
 * - **Streaming Support**: Stream responses in real-time
 * - **Structured Outputs**: Generate validated structured data
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Basic agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful math assistant.',
 *   tools: {
 *     add: {
 *       description: 'Add two numbers',
 *       parameters: z.object({
 *         a: z.number(),
 *         b: z.number(),
 *       }),
 *       execute: async ({ a, b }) => a + b,
 *     },
 *     multiply: {
 *       description: 'Multiply two numbers',
 *       parameters: z.object({
 *         a: z.number(),
 *         b: z.number(),
 *       }),
 *       execute: async ({ a, b }) => a * b,
 *     },
 *   },
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'What is (5 + 3) * 2?'
 * });
 * console.log(result.text); // "16"
 * ```
 *
 * @example
 * ```typescript
 * // Agent with callbacks and stop conditions
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { /* ... */ },
 *   stopWhen: stepCountIs(10), // Stop after 10 steps
 *   onStepFinish: (step) => {
 *     console.log(`Step ${step.stepNumber} completed`);
 *     console.log(`Tool calls:`, step.toolCalls);
 *   },
 *   onFinish: (result) => {
 *     console.log(`Total steps: ${result.steps.length}`);
 *     console.log(`Total usage:`, result.totalUsage);
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Agent with structured output
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'Extract user information',
 *   output: {
 *     type: 'object',
 *     schema: z.object({
 *       name: z.string(),
 *       age: z.number(),
 *       email: z.string().email(),
 *     }),
 *   },
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'My name is John, I am 30 years old, and my email is john@example.com'
 * });
 * console.log(result.output); // { name: 'John', age: 30, email: 'john@example.com' }
 * ```
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  /**
   * The agent interface version identifier.
   */
  readonly version = 'agent-v1';

  /**
   * Internal settings configuration for the agent.
   * @private
   */
  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param settings - Configuration settings for the agent, including model, tools,
   *                   instructions, and callbacks.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   instructions: 'You are a helpful assistant',
   *   tools: {
   *     getCurrentTime: {
   *       description: 'Get the current time',
   *       parameters: z.object({}),
   *       execute: async () => new Date().toISOString(),
   *     },
   *   },
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * Gets the unique identifier of the agent.
   *
   * @returns The agent ID, or undefined if not set.
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * Gets the set of tools available to the agent.
   *
   * @returns The tools object containing all available tools.
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the call parameters by merging settings with call options.
   *
   * This internal method:
   * 1. Merges agent settings with call-specific options
   * 2. Applies the default stop condition (stepCountIs(20)) if not specified
   * 3. Calls the prepareCall hook if provided
   * 4. Transforms instructions into system prompt format
   *
   * @param options - The call parameters from generate() or stream()
   * @returns Prepared parameters ready for generateText or streamText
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
   * This method executes the tool loop until completion and returns the full result.
   * The agent will automatically:
   * - Call the LLM with the provided prompt
   * - Execute any requested tool calls
   * - Continue the loop with tool results
   * - Stop when completion criteria are met
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise that resolves to the complete generation result with all steps and tool calls
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is the weather in Paris and London?'
   * });
   *
   * console.log(result.text); // Final response
   * console.log(result.steps.length); // Number of steps taken
   * console.log(result.toolCalls); // All tool calls made
   * console.log(result.totalUsage); // Token usage across all steps
   * ```
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams output from the agent (streaming mode).
   *
   * This method executes the tool loop and returns a stream that emits chunks
   * of the response as they become available. Use this for real-time user interfaces
   * where you want to display partial results as they are generated.
   *
   * The stream includes:
   * - Text deltas as they're generated
   * - Tool calls as they're made
   * - Tool results as they complete
   * - Step transitions
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   * @returns A promise that resolves to a streaming result object
   *
   * @example
   * ```typescript
   * const stream = await agent.stream({
   *   prompt: 'Research the latest AI developments'
   * });
   *
   * // Stream text to the console
   * for await (const chunk of stream.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Or handle all event types
   * for await (const part of stream.fullStream) {
   *   switch (part.type) {
   *     case 'text-delta':
   *       process.stdout.write(part.textDelta);
   *       break;
   *     case 'tool-call':
   *       console.log(`Calling tool: ${part.toolName}`);
   *       break;
   *     case 'tool-result':
   *       console.log(`Tool result:`, part.result);
   *       break;
   *   }
   * }
   * ```
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
