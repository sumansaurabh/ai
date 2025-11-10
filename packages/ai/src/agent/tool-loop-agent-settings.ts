/**
 * @file tool-loop-agent-settings.ts
 * @description Configuration types and options for ToolLoopAgent instances.
 *
 * This file defines the comprehensive settings interface for configuring a ToolLoopAgent.
 * These settings control every aspect of agent behavior, from the language model and tools
 * to callbacks, stop conditions, and advanced features like structured output and tool repair.
 *
 * The settings combine:
 * - Model configuration (model, temperature, tokens, etc.)
 * - Tool configuration (tools, tool choice, active tools)
 * - Execution control (stop conditions, step preparation)
 * - Observability (callbacks for steps and completion)
 * - Advanced features (output schemas, tool repair, context)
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
 * Comprehensive configuration options for ToolLoopAgent.
 *
 * This type defines all the settings available when creating a ToolLoopAgent instance.
 * It extends CallSettings to inherit common model parameters like temperature and maxTokens,
 * and adds agent-specific configuration for tools, loops, callbacks, and more.
 *
 * Required Settings:
 * - model: The language model to use for generation
 *
 * Optional Settings (organized by category):
 *
 * Identity:
 * - id: Unique identifier for the agent
 * - instructions: System instructions/prompt for the agent
 *
 * Tools:
 * - tools: The tools available to the agent
 * - toolChoice: Strategy for tool selection ('auto', 'required', specific tool, etc.)
 * - activeTools: Runtime filtering of available tools
 *
 * Execution Control:
 * - stopWhen: Condition(s) for terminating the tool loop (default: stepCountIs(20))
 * - prepareStep: Hook to customize settings before each step
 * - prepareCall: Hook to transform parameters before agent invocation
 *
 * Output:
 * - output: Schema for structured output generation
 *
 * Callbacks:
 * - onStepFinish: Called after each step completes
 * - onFinish: Called when all steps are complete
 *
 * Advanced:
 * - experimental_repairToolCall: Function to fix malformed tool calls
 * - experimental_context: Context passed to tool executions
 * - experimental_telemetry: Telemetry configuration
 * - callOptionsSchema: Schema for validating custom call options
 *
 * @template CALL_OPTIONS - Custom options type for agent calls (use 'never' if not needed)
 * @template TOOLS - The set of tools available to the agent (must extend ToolSet)
 * @template OUTPUT - The structured output schema type (must extend Output)
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, stepCountIs } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings = {
 *   // Required
 *   model: openai('gpt-4'),
 *
 *   // Identity
 *   id: 'research-agent',
 *   instructions: 'You are a helpful research assistant.',
 *
 *   // Tools
 *   tools: {
 *     search: {
 *       description: 'Search the web',
 *       parameters: z.object({ query: z.string() }),
 *       execute: async ({ query }) => {
 *         return await searchAPI(query);
 *       }
 *     }
 *   },
 *   toolChoice: 'auto',
 *
 *   // Execution control
 *   stopWhen: stepCountIs(15),
 *   prepareStep: ({ tools, finishReasons }) => {
 *     // Customize settings per step
 *     if (finishReasons.includes('tool-calls')) {
 *       return { temperature: 0.3 }; // Lower temp for tool usage
 *     }
 *     return { temperature: 0.7 };
 *   },
 *
 *   // Callbacks
 *   onStepFinish: (step) => {
 *     console.log(`Step ${step.stepNumber}:`, step.text);
 *   },
 *   onFinish: ({ steps, totalUsage }) => {
 *     console.log(`Completed in ${steps.length} steps`);
 *     console.log(`Total tokens: ${totalUsage.totalTokens}`);
 *   },
 *
 *   // Model parameters
 *   temperature: 0.7,
 *   maxOutputTokens: 2000,
 * };
 *
 * const agent = new ToolLoopAgent(settings);
 * ```
 *
 * @example
 * ```typescript
 * // Agent with structured output
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   output: z.object({
 *     answer: z.string().describe('The main answer'),
 *     confidence: z.number().min(0).max(1),
 *     sources: z.array(z.string())
 *   })
 * };
 * ```
 *
 * @see {@link ToolLoopAgent} for usage of these settings
 * @see {@link StopCondition} for stop condition options
 * @see {@link ToolChoice} for tool selection strategies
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
