/**
 * @fileoverview Configuration settings for ToolLoopAgent.
 *
 * This module defines the ToolLoopAgentSettings type which contains all configuration
 * options for creating and customizing a ToolLoopAgent, including model selection,
 * tools, instructions, callbacks, and various generation parameters.
 *
 * @module tool-loop-agent-settings
 */

import {
  FlexibleSchema,
  MaybePromiseLike,
  ProviderOptions,
} from '@ai-sdk/provider-utils';
import { Output } from '../generate-text/output';
import { PrepareStepFunction } from '../generate-text/prepare-step';
import { StopCondition } from '../generate-text/stop-condition';
import { ToolCallRepairFunction } from '../generate-text/tool-call-repair-function';
import { ToolSet } from '../generate-text/tool-set';
import { CallSettings } from '../prompt/call-settings';
import { Prompt } from '../prompt/prompt';
import { TelemetrySettings } from '../telemetry/telemetry-settings';
import { LanguageModel, ToolChoice } from '../types/language-model';
import { AgentCallParameters } from './agent';
import { ToolLoopAgentOnFinishCallback } from './tool-loop-agent-on-finish-callback';
import { ToolLoopAgentOnStepFinishCallback } from './tool-loop-agent-on-step-finish-callback';

/**
 * Complete configuration settings for creating a ToolLoopAgent.
 *
 * This type extends CallSettings and includes all options for configuring an agent's
 * behavior, including the model, tools, instructions, stop conditions, callbacks,
 * and various generation parameters.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentSettings } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant',
 *   tools: {
 *     getCurrentTime: {
 *       description: 'Get the current time',
 *       parameters: z.object({}),
 *       execute: async () => new Date().toISOString(),
 *     },
 *   },
 *   temperature: 0.7,
 *   maxOutputTokens: 2000,
 *   stopWhen: stepCountIs(15),
 *   onStepFinish: (step) => {
 *     console.log(`Step completed: ${step.stepNumber}`);
 *   },
 * };
 *
 * const agent = new ToolLoopAgent(settings);
 * ```
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * Optional unique identifier for the agent.
   *
   * This can be used for tracking, logging, and debugging purposes.
   *
   * @example
   * ```typescript
   * id: 'weather-agent-v1'
   * ```
   */
  id?: string;

  /**
   * System instructions that define the agent's behavior and personality.
   *
   * These instructions are sent as the system message to the LLM and guide
   * how the agent responds and uses tools. This is equivalent to the `system`
   * parameter in other AI SDK functions.
   *
   * @example
   * ```typescript
   * instructions: 'You are a helpful weather assistant. Always provide temperature in Celsius and Fahrenheit.'
   * ```
   */
  instructions?: string;

  /**
   * The language model to use for the agent.
   *
   * This is a required parameter that specifies which LLM will power the agent.
   * The model must support tool calling if tools are provided.
   *
   * @example
   * ```typescript
   * import { openai } from '@ai-sdk/openai';
   * import { anthropic } from '@ai-sdk/anthropic';
   *
   * model: openai('gpt-4-turbo')
   * // or
   * model: anthropic('claude-3-5-sonnet-20241022')
   * ```
   */
  model: LanguageModel;

  /**
   * The tools that the agent can call during execution.
   *
   * Tools are functions that the agent can invoke to perform actions or retrieve
   * information. Each tool must have a description, parameters schema (using Zod),
   * and an execute function. The model must support tool calling to use this feature.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * tools: {
   *   getWeather: {
   *     description: 'Get weather for a location',
   *     parameters: z.object({
   *       location: z.string().describe('City name'),
   *       unit: z.enum(['celsius', 'fahrenheit']).optional(),
   *     }),
   *     execute: async ({ location, unit = 'celsius' }) => {
   *       // Call weather API
   *       return { temperature: 22, condition: 'sunny', unit };
   *     },
   *   },
   *   searchWeb: {
   *     description: 'Search the web for information',
   *     parameters: z.object({
   *       query: z.string(),
   *     }),
   *     execute: async ({ query }) => {
   *       // Call search API
   *       return { results: [...] };
   *     },
   *   },
   * }
   * ```
   */
  tools?: TOOLS;

  /**
   * Strategy for how the model should choose tools to call.
   *
   * - `'auto'` (default): The model decides when to call tools
   * - `'required'`: The model must call at least one tool
   * - `'none'`: The model cannot call tools
   * - `{ type: 'tool', toolName: 'toolName' }`: Force a specific tool to be called
   *
   * @default 'auto'
   *
   * @example
   * ```typescript
   * toolChoice: 'required' // Model must use a tool
   * // or
   * toolChoice: { type: 'tool', toolName: 'getWeather' } // Force specific tool
   * ```
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
   * Condition(s) for stopping the tool loop.
   *
   * The agent will stop when the specified condition is met. You can provide
   * a single condition or an array of conditions (any match will stop the loop).
   * Built-in conditions include:
   * - `stepCountIs(n)`: Stop after n steps
   * - `toolCallCountIs(n)`: Stop after n tool calls
   * - Custom conditions can be created
   *
   * @default stepCountIs(20)
   *
   * @example
   * ```typescript
   * import { stepCountIs, toolCallCountIs } from 'ai';
   *
   * stopWhen: stepCountIs(10) // Stop after 10 steps
   * // or
   * stopWhen: [stepCountIs(15), toolCallCountIs(20)] // Stop when either condition is met
   * ```
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
   * Optional telemetry configuration for monitoring and observability.
   *
   * Configure telemetry settings to track agent performance, usage, and behavior.
   * This is an experimental feature and may change.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * experimental_telemetry: {
   *   isEnabled: true,
   *   functionId: 'weather-agent',
   *   metadata: { version: '1.0' }
   * }
   * ```
   */
  experimental_telemetry?: TelemetrySettings;

  /**
   * Limits which tools are available without changing the type signature.
   *
   * This allows you to dynamically restrict which tools the agent can use
   * while maintaining full TypeScript typing for tool calls and results.
   * Useful for conditional tool availability based on context or permissions.
   *
   * @example
   * ```typescript
   * // Only allow weather and time tools, not search
   * activeTools: ['getWeather', 'getCurrentTime']
   * ```
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
   * Configuration for generating structured outputs.
   *
   * Specify a schema to force the agent to return structured data in a specific
   * format. The schema can be defined using Zod or JSON Schema.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * output: {
   *   type: 'object',
   *   schema: z.object({
   *     summary: z.string(),
   *     keyPoints: z.array(z.string()),
   *     confidence: z.number().min(0).max(1),
   *   }),
   * }
   * ```
   */
  output?: OUTPUT;

  /**
   * Hook to customize settings for each individual step.
   *
   * This function is called before each LLM call, allowing you to dynamically
   * adjust parameters like temperature, activeTools, or other settings based
   * on the current state of the conversation.
   *
   * @example
   * ```typescript
   * prepareStep: ({ stepNumber, toolCallCount }) => {
   *   // Reduce temperature as steps progress
   *   return {
   *     temperature: Math.max(0.3, 0.9 - (stepNumber * 0.1)),
   *   };
   * }
   * ```
   */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
   * Function to repair malformed tool calls.
   *
   * When a tool call fails to parse, this function is called to attempt to
   * fix the tool call arguments. This is useful for handling LLM output
   * inconsistencies or format errors.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * experimental_repairToolCall: ({ toolCall, error }) => {
   *   // Try to fix common JSON errors
   *   if (error.message.includes('trailing comma')) {
   *     const fixed = toolCall.args.replace(/,\s*}/, '}');
   *     return JSON.parse(fixed);
   *   }
   *   return null; // Cannot repair
   * }
   * ```
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback invoked after each step (LLM call) completes.
   *
   * This includes both intermediate steps (with tool calls) and the final step.
   * Use this to log progress, update UI, or make decisions based on intermediate results.
   *
   * @example
   * ```typescript
   * onStepFinish: (step) => {
   *   console.log(`Step ${step.stepNumber}: ${step.text}`);
   *   console.log(`Tools called:`, step.toolCalls.map(tc => tc.toolName));
   *   console.log(`Usage:`, step.usage);
   * }
   * ```
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback invoked when all steps are complete.
   *
   * This is called once after the tool loop terminates, providing access to
   * the complete result including all steps, tool calls, and aggregated usage.
   *
   * @example
   * ```typescript
   * onFinish: (result) => {
   *   console.log(`Completed in ${result.steps.length} steps`);
   *   console.log(`Total tokens:`, result.totalUsage.totalTokens);
   *   console.log(`Final response:`, result.text);
   * }
   * ```
   */
  onFinish?: ToolLoopAgentOnFinishCallback<NoInfer<TOOLS>>;

  /**
   * Additional provider-specific options.
   *
   * These options are passed through to the underlying model provider,
   * enabling provider-specific functionality that is fully encapsulated
   * in the provider implementation.
   *
   * @example
   * ```typescript
   * providerOptions: {
   *   anthropic: {
   *     cacheControl: { type: 'ephemeral' }
   *   }
   * }
   * ```
   */
  providerOptions?: ProviderOptions;

  /**
   * Context object passed to all tool execute functions.
   *
   * Use this to provide shared context like database connections, user info,
   * or configuration to your tools without needing to close over them.
   *
   * @experimental This feature can break in patch releases.
   *
   * @default undefined
   *
   * @example
   * ```typescript
   * experimental_context: {
   *   userId: '123',
   *   database: dbConnection,
   *   apiKeys: { weather: '...' }
   * }
   *
   * // In tool execute function:
   * execute: async ({ location }, { context }) => {
   *   const apiKey = context.apiKeys.weather;
   *   // Use apiKey to call weather API
   * }
   * ```
   */
  experimental_context?: unknown;

  /**
   * Schema for validating custom call options.
   *
   * If your agent accepts custom options in the `options` parameter of
   * generate() or stream(), provide a schema here to validate them.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * type MyOptions = { locale: string; debug: boolean };
   *
   * callOptionsSchema: z.object({
   *   locale: z.string().default('en'),
   *   debug: z.boolean().default(false),
   * })
   * ```
   */
  callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>;

  /**
   * Hook to transform call parameters before execution.
   *
   * This function is called before generate() or stream() executes, allowing you
   * to implement custom logic like:
   * - Dynamic prompt templates based on call options
   * - Conditional tool availability
   * - Parameter transformation
   * - Custom model selection
   *
   * @example
   * ```typescript
   * type MyOptions = { locale: string };
   *
   * prepareCall: async ({ options, prompt }) => {
   *   const locale = options?.locale || 'en';
   *   return {
   *     model: openai('gpt-4'),
   *     instructions: `Respond in ${locale}. ${prompt}`,
   *     temperature: locale === 'en' ? 0.7 : 0.5,
   *   };
   * }
   * ```
   */
  prepareCall?: (
    options: AgentCallParameters<CALL_OPTIONS> &
      Pick<
        ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>,
        | 'model'
        | 'tools'
        | 'maxOutputTokens'
        | 'temperature'
        | 'topP'
        | 'topK'
        | 'presencePenalty'
        | 'frequencyPenalty'
        | 'stopSequences'
        | 'seed'
        | 'headers'
        | 'instructions'
        | 'stopWhen'
        | 'experimental_telemetry'
        | 'activeTools'
        | 'providerOptions'
        | 'experimental_context'
      >,
  ) => MaybePromiseLike<
    Pick<
      ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>,
      | 'model'
      | 'tools'
      | 'maxOutputTokens'
      | 'temperature'
      | 'topP'
      | 'topK'
      | 'presencePenalty'
      | 'frequencyPenalty'
      | 'stopSequences'
      | 'seed'
      | 'headers'
      | 'instructions'
      | 'stopWhen'
      | 'experimental_telemetry'
      | 'activeTools'
      | 'providerOptions'
      | 'experimental_context'
    > &
      Omit<Prompt, 'system'>
  >;
};
