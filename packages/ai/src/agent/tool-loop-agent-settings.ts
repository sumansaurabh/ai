/**
 * Tool Loop Agent Settings Module
 *
 * This module defines the configuration options for creating and customizing
 * a ToolLoopAgent, including model selection, tools, stop conditions, callbacks,
 * and advanced features like structured outputs and tool call repair.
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
 * Configuration options for a ToolLoopAgent.
 *
 * This type defines all the settings that can be configured when creating
 * a ToolLoopAgent, including the language model, tools, instructions, stop
 * conditions, callbacks, and various advanced features.
 *
 * @template CALL_OPTIONS - Optional call-specific options type (use `never` if not needed)
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 *
 * @remarks
 * Extends CallSettings to include all standard model call parameters like
 * maxOutputTokens, temperature, topP, etc.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentSettings } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings = {
 *   id: 'my-research-agent',
 *   model: openai('gpt-4'),
 *   instructions: 'You are a research assistant that helps find and analyze information.',
 *   tools: {
 *     search: {
 *       description: 'Search for information',
 *       parameters: z.object({
 *         query: z.string(),
 *       }),
 *       execute: async ({ query }) => {
 *         return await performSearch(query);
 *       },
 *     },
 *   },
 *   temperature: 0.7,
 *   maxOutputTokens: 2000,
 *   stopWhen: stepCountIs(15),
 *   onStepFinish: (step) => {
 *     console.log(`Step ${step.stepNumber} completed`);
 *   },
 * };
 * ```
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * The unique identifier for the agent.
   *
   * @remarks
   * Used for logging, debugging, and tracking agent instances.
   * If not provided, the agent will not have an explicit ID.
   *
   * @example
   * ```typescript
   * id: 'customer-support-agent'
   * ```
   */
  id?: string;

  /**
   * System instructions for the agent.
   *
   * @remarks
   * These instructions define the agent's role, behavior, and capabilities.
   * They are passed as a system message to the language model.
   *
   * @example
   * ```typescript
   * instructions: 'You are a helpful customer support agent. Be concise and professional.'
   * ```
   */
  instructions?: string;

  /**
   * The language model to use for generating responses.
   *
   * @remarks
   * Must be a model that supports the features you're using (e.g., tool calling,
   * structured outputs). Different providers offer different capabilities.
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
   * @remarks
   * Tools enable the agent to perform actions like API calls, database queries,
   * calculations, or any other programmatic operations. The language model needs
   * to support tool calling for this feature to work.
   *
   * Each tool consists of:
   * - description: What the tool does (shown to the LLM)
   * - parameters: A Zod schema defining the tool's input
   * - execute: An optional async function that runs when the tool is called
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * tools: {
   *   getWeather: {
   *     description: 'Get current weather for a location',
   *     parameters: z.object({
   *       location: z.string().describe('City name'),
   *       unit: z.enum(['celsius', 'fahrenheit']).optional(),
   *     }),
   *     execute: async ({ location, unit = 'celsius' }) => {
   *       const data = await fetchWeather(location);
   *       return { temp: data.temp, unit, conditions: data.conditions };
   *     },
   *   },
   * }
   * ```
   */
  tools?: TOOLS;

  /**
   * Strategy for tool selection by the language model.
   *
   * @remarks
   * - 'auto': Model decides whether to call tools (default)
   * - 'required': Model must call at least one tool
   * - 'none': Model cannot call any tools
   * - { type: 'tool', toolName: 'name' }: Model must call the specified tool
   *
   * @default 'auto'
   *
   * @example
   * ```typescript
   * // Require a specific tool to be called
   * toolChoice: { type: 'tool', toolName: 'search' }
   *
   * // Require any tool to be called
   * toolChoice: 'required'
   * ```
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
   * Condition(s) for stopping the tool loop execution.
   *
   * @remarks
   * The agent will stop when any of the following occurs:
   * - A stop condition is met
   * - The LLM returns a finish reason other than 'tool-calls'
   * - A tool without an execute function is called
   * - A tool call requires user approval
   *
   * When multiple conditions are provided as an array, the loop stops when
   * ANY condition is met (OR logic).
   *
   * @default stepCountIs(20)
   *
   * @example
   * ```typescript
   * import { stepCountIs } from 'ai';
   *
   * // Stop after 10 steps
   * stopWhen: stepCountIs(10)
   *
   * // Stop on multiple conditions
   * stopWhen: [
   *   stepCountIs(15),
   *   (step) => step.usage.totalTokens > 10000,
   *   (step) => step.toolResults.some(r => r.result?.shouldStop),
   * ]
   * ```
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
   * Telemetry configuration for monitoring and observability.
   *
   * @remarks
   * Enables integration with observability platforms for tracking agent
   * performance, costs, and behavior. This is an experimental feature.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * experimental_telemetry: {
   *   isEnabled: true,
   *   functionId: 'agent-execution',
   * }
   * ```
   */
  experimental_telemetry?: TelemetrySettings;

  /**
   * Limits which tools are available for the model to call.
   *
   * @remarks
   * This allows you to dynamically control which tools the agent can use
   * without changing the type definitions. Useful for implementing tool
   * permissions or context-dependent tool availability.
   *
   * @example
   * ```typescript
   * // Only allow search and summarize tools
   * activeTools: ['search', 'summarize']
   *
   * // Dynamically set based on user permissions
   * activeTools: user.isAdmin ? ['search', 'delete', 'update'] : ['search']
   * ```
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
   * Schema for generating structured outputs.
   *
   * @remarks
   * When provided, the agent will generate a structured output that conforms
   * to this schema in addition to text. Useful for extracting structured data
   * from conversations or ensuring consistent output format.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * output: schema(z.object({
   *   summary: z.string(),
   *   sentiment: z.enum(['positive', 'neutral', 'negative']),
   *   keyPoints: z.array(z.string()),
   * }))
   * ```
   */
  output?: OUTPUT;

  /**
   * Function to customize settings for each step of the tool loop.
   *
   * @remarks
   * Called before each LLM invocation, allowing you to modify parameters
   * like temperature, max tokens, or even the model itself based on the
   * current step context.
   *
   * @example
   * ```typescript
   * prepareStep: ({ step, stepNumber }) => {
   *   // Increase temperature for creative steps
   *   if (stepNumber > 5) {
   *     return { temperature: 0.9 };
   *   }
   *   // Use faster model for tool result processing
   *   if (step.toolResults?.length > 0) {
   *     return { model: openai('gpt-3.5-turbo') };
   *   }
   *   return {};
   * }
   * ```
   */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
   * Function to repair malformed tool calls.
   *
   * @remarks
   * When a tool call fails to parse, this function is called to attempt
   * automatic repair. Useful for handling minor formatting issues or
   * model mistakes without failing the entire agent execution.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * experimental_repairToolCall: async ({ toolCall, error }) => {
   *   // Try to fix common JSON issues
   *   if (error.message.includes('JSON')) {
   *     const fixed = toolCall.args.replace(/'/g, '"');
   *     return { args: fixed };
   *   }
   *   return null; // Cannot repair
   * }
   * ```
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback invoked after each step (LLM call) completes.
   *
   * @remarks
   * Called for every step in the tool loop, including intermediate steps.
   * Useful for logging, monitoring, or implementing custom step-based logic.
   * The callback can be async.
   *
   * @example
   * ```typescript
   * onStepFinish: async (stepResult) => {
   *   console.log(`Step ${stepResult.stepNumber} completed`);
   *   console.log(`Text: ${stepResult.text}`);
   *   console.log(`Tool calls: ${stepResult.toolCalls.length}`);
   *
   *   // Log to analytics
   *   await analytics.trackStep({
   *     stepNumber: stepResult.stepNumber,
   *     usage: stepResult.usage,
   *   });
   * }
   * ```
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback invoked when all steps are finished and the agent execution is complete.
   *
   * @remarks
   * Called once at the end of the entire agent execution with the final result
   * and information about all steps. Useful for final processing, logging,
   * or triggering post-execution actions. The callback can be async.
   *
   * @example
   * ```typescript
   * onFinish: async (result) => {
   *   console.log(`Agent completed in ${result.steps.length} steps`);
   *   console.log(`Final text: ${result.text}`);
   *   console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
   *
   *   // Save to database
   *   await db.saveAgentExecution({
   *     text: result.text,
   *     steps: result.steps.length,
   *     usage: result.totalUsage,
   *   });
   * }
   * ```
   */
  onFinish?: ToolLoopAgentOnFinishCallback<NoInfer<TOOLS>>;

  /**
Additional provider-specific options. They are passed through
to the provider from the AI SDK and enable provider-specific
functionality that can be fully encapsulated in the provider.
         */
  providerOptions?: ProviderOptions;

  /**
   * Context that is passed into tool calls.
   *
   * Experimental (can break in patch releases).
   *
   * @default undefined
   */
  experimental_context?: unknown;

  /**
   * The schema for the call options.
   */
  callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>;

  /**
   * Prepare the parameters for the generateText or streamText call.
   *
   * You can use this to have templates based on call options.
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
