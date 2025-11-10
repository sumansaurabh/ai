/**
 * @fileoverview Configuration settings for ToolLoopAgent.
 *
 * This module defines the ToolLoopAgentSettings type, which specifies all configuration
 * options available when creating a ToolLoopAgent. These settings control the agent's
 * behavior, including model selection, tool configuration, stop conditions, callbacks,
 * and various generation parameters.
 *
 * @module agent/tool-loop-agent-settings
 * @see {@link ToolLoopAgent} for usage of these settings
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentSettings } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant',
 *   tools: {
 *     // Define tools here
 *   },
 *   maxOutputTokens: 1000,
 *   temperature: 0.7,
 *   stopWhen: stepCountIs(15),
 *   onStepFinish: async (step) => {
 *     console.log('Step completed:', step);
 *   }
 * };
 * ```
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
 * Configuration options for creating a ToolLoopAgent.
 *
 * This type extends CallSettings and includes all options needed to configure an agent's
 * behavior, including the language model, tools, stop conditions, callbacks, and various
 * generation parameters like temperature and token limits.
 *
 * @template CALL_OPTIONS - Custom options type that can be passed to agent calls. Use `never` for no options.
 * @template TOOLS - A ToolSet defining the tools available to the agent. Defaults to empty object.
 * @template OUTPUT - Output schema type for structured generation. Use `never` for no schema.
 *
 * @extends {CallSettings}
 *
 * @property {string} [id] - Optional unique identifier for the agent
 * @property {string} [instructions] - System instructions that guide the agent's behavior
 * @property {LanguageModel} model - The language model to use for generation (required)
 * @property {TOOLS} [tools] - Tools that the agent can call during execution
 * @property {ToolChoice<TOOLS>} [toolChoice] - Strategy for tool selection (default: 'auto')
 * @property {StopCondition<TOOLS> | Array<StopCondition<TOOLS>>} [stopWhen] - Conditions to stop execution (default: stepCountIs(20))
 * @property {TelemetrySettings} [experimental_telemetry] - Optional telemetry configuration
 * @property {Array<keyof TOOLS>} [activeTools] - Subset of tools to make available
 * @property {OUTPUT} [output] - Schema for structured output generation
 * @property {PrepareStepFunction<TOOLS>} [prepareStep] - Hook to customize each step's settings
 * @property {ToolCallRepairFunction<TOOLS>} [experimental_repairToolCall] - Function to repair failed tool call parsing
 * @property {ToolLoopAgentOnStepFinishCallback<TOOLS>} [onStepFinish] - Callback after each step completes
 * @property {ToolLoopAgentOnFinishCallback<TOOLS>} [onFinish] - Callback after all steps complete
 * @property {ProviderOptions} [providerOptions] - Provider-specific options
 * @property {unknown} [experimental_context] - Context passed to tool executions
 * @property {FlexibleSchema<CALL_OPTIONS>} [callOptionsSchema] - Schema for validating call options
 * @property {function} [prepareCall] - Hook to prepare or template the generation call
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentSettings, stepCountIs } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a research assistant.',
 *   tools: {
 *     search: tool({
 *       description: 'Search the web',
 *       parameters: z.object({ query: z.string() }),
 *       execute: async ({ query }) => {
 *         // Search implementation
 *       }
 *     })
 *   },
 *   maxOutputTokens: 2000,
 *   temperature: 0.3,
 *   stopWhen: [
 *     stepCountIs(10),
 *     (result) => result.text.includes('COMPLETE')
 *   ],
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber}: ${step.text}`);
 *   },
 *   onFinish: async (result) => {
 *     console.log(`Completed in ${result.steps.length} steps`);
 *     console.log(`Total tokens used: ${result.totalUsage.totalTokens}`);
 *   }
 * };
 * ```
 *
 * @see {@link ToolLoopAgent} for using these settings
 * @see {@link CallSettings} for inherited options
 * @see {@link StopCondition} for stop condition types
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * The id of the agent.
   */
  id?: string;

  /**
   * The instructions for the agent.
   */
  instructions?: string;

  /**
The language model to use.
   */
  model: LanguageModel;

  /**
The tools that the model can call. The model needs to support calling tools.
*/
  tools?: TOOLS;

  /**
The tool choice strategy. Default: 'auto'.
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
Condition for stopping the generation when there are tool results in the last step.
When the condition is an array, any of the conditions can be met to stop the generation.

@default stepCountIs(20)
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
Optional telemetry configuration (experimental).
   */
  experimental_telemetry?: TelemetrySettings;

  /**
Limits the tools that are available for the model to call without
changing the tool call and result types in the result.
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
Optional specification for generating structured outputs.
   */
  output?: OUTPUT;

  /**
Optional function that you can use to provide different settings for a step.
  */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
A function that attempts to repair a tool call that failed to parse.
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback that is called when each step (LLM call) is finished, including intermediate steps.
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback that is called when all steps are finished and the response is complete.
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
