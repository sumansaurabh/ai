/**
 * @fileoverview
 * Configuration settings and types for ToolLoopAgent.
 *
 * This module defines the comprehensive settings interface for configuring
 * ToolLoopAgent instances, including model configuration, tool management,
 * stop conditions, callbacks, and advanced features.
 *
 * @module tool-loop-agent-settings
 *
 * @example Basic configuration
 * ```typescript
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant',
 *   tools: { weatherTool, calculatorTool },
 * };
 * ```
 *
 * @example Advanced configuration
 * ```typescript
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   temperature: 0.7,
 *   maxOutputTokens: 2000,
 *   stopWhen: [stepCountIs(10), responseIncludesText('COMPLETE')],
 *   onStepFinish: async (result) => {
 *     await logStep(result);
 *   },
 *   onFinish: async (result) => {
 *     await saveResults(result);
 *   },
 *   prepareStep: ({ toolCalls }) => ({
 *     temperature: toolCalls.length > 0 ? 0.3 : 0.7,
 *   }),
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
 * Configuration options for a ToolLoopAgent.
 *
 * This comprehensive settings interface allows you to configure every aspect
 * of the agent's behavior, from the language model and tools to stop conditions,
 * callbacks, and advanced features like structured output and step preparation.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent calls (use `never` if no options)
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema (use `never` if no structured output)
 *
 * @example Minimal configuration
 * ```typescript
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   tools: {},
 * };
 * ```
 *
 * @example Full-featured configuration
 * ```typescript
 * const settings: ToolLoopAgentSettings = {
 *   id: 'research-agent-v1',
 *   model: openai('gpt-4'),
 *   instructions: 'You are a research assistant',
 *   tools: { searchTool, readTool, saveTool },
 *   toolChoice: 'auto',
 *   temperature: 0.7,
 *   maxOutputTokens: 4000,
 *   stopWhen: stepCountIs(15),
 *   onStepFinish: async (step) => console.log(`Step ${step.stepNumber}`),
 *   onFinish: async (result) => console.log('Complete!'),
 *   experimental_telemetry: { isEnabled: true },
 * };
 * ```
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
