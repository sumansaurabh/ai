/**
 * @fileoverview
 * Configuration settings for ToolLoopAgent.
 *
 * This module defines the comprehensive set of configuration options available
 * when creating a ToolLoopAgent. Settings control model behavior, tool execution,
 * loop termination, callbacks, and advanced features like structured output and
 * custom call preparation.
 *
 * @module agent/tool-loop-agent-settings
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
 * This type extends {@link CallSettings} with agent-specific options including
 * instructions, tools, callbacks, and loop control. It provides fine-grained
 * control over agent behavior and lifecycle.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Defaults to an empty set.
 * @typeParam OUTPUT - The type of structured output the agent can generate. Use `never` if no structured output is needed.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, ToolLoopAgentSettings } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings<never, typeof tools, never> = {
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant.',
 *   tools: {
 *     calculate: {
 *       description: 'Perform calculations',
 *       parameters: z.object({ expr: z.string() }),
 *       execute: async ({ expr }) => eval(expr)
 *     }
 *   },
 *   stopWhen: stepCountIs(10),
 *   temperature: 0.7,
 *   maxOutputTokens: 2000,
 *   onStepFinish: async (step) => {
 *     console.log('Step completed', step);
 *   }
 * };
 *
 * const agent = new ToolLoopAgent(settings);
 * ```
 *
 * @see {@link ToolLoopAgent} for the agent implementation that uses these settings
 * @see {@link CallSettings} for inherited model configuration options
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * Optional unique identifier for the agent.
   *
   * This ID can be used to distinguish between different agent instances
   * in logs, telemetry, or debugging scenarios.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   id: 'customer-support-agent',
   *   model: openai('gpt-4-turbo'),
   *   // ...
   * });
   * ```
   */
  id?: string;

  /**
   * System instructions for the agent.
   *
   * These instructions set the agent's role, behavior, and guidelines.
   * They are sent as the system message to the language model.
   *
   * @remarks
   * Instructions are static per agent instance but can be dynamically
   * modified using the `prepareCall` function.
   *
   * @example
   * ```typescript
   * instructions: `You are a helpful customer support agent.
   * Always be polite and professional.
   * Use the available tools to look up customer information.`
   * ```
   */
  instructions?: string;

  /**
   * The language model to use for generation.
   *
   * Must be a language model instance from an AI SDK provider
   * (e.g., OpenAI, Anthropic, Google, etc.).
   *
   * @example
   * ```typescript
   * import { openai } from '@ai-sdk/openai';
   * import { anthropic } from '@ai-sdk/anthropic';
   *
   * // OpenAI
   * model: openai('gpt-4-turbo')
   *
   * // Anthropic
   * model: anthropic('claude-3-opus-20240229')
   * ```
   */
  model: LanguageModel;

  /**
   * The set of tools that the agent can use.
   *
   * Each tool must have:
   * - `description`: A clear description for the model to understand when to use it
   * - `parameters`: A Zod schema defining the tool's input parameters
   * - `execute`: An async function that executes the tool (optional if tool requires approval)
   *
   * @remarks
   * The model needs to support function calling for tools to work.
   *
   * @example
   * ```typescript
   * tools: {
   *   getWeather: {
   *     description: 'Get current weather for a location',
   *     parameters: z.object({
   *       location: z.string().describe('City name'),
   *       unit: z.enum(['celsius', 'fahrenheit']).optional()
   *     }),
   *     execute: async ({ location, unit = 'celsius' }) => {
   *       const data = await fetchWeather(location);
   *       return { temperature: data.temp, unit };
   *     }
   *   },
   *   searchDocs: {
   *     description: 'Search documentation',
   *     parameters: z.object({ query: z.string() }),
   *     execute: async ({ query }) => {
   *       return await searchDatabase(query);
   *     }
   *   }
   * }
   * ```
   */
  tools?: TOOLS;

  /**
   * Strategy for tool selection by the model.
   *
   * - `'auto'`: Model decides whether to call tools (default)
   * - `'required'`: Model must call at least one tool
   * - `'none'`: Model cannot call any tools
   * - `{ type: 'tool', toolName: string }`: Model must call the specified tool
   *
   * @default 'auto'
   *
   * @example
   * ```typescript
   * // Force model to use tools
   * toolChoice: 'required'
   *
   * // Force specific tool
   * toolChoice: { type: 'tool', toolName: 'getWeather' }
   * ```
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
   * Condition(s) for stopping the tool loop.
   *
   * The loop terminates when any condition is met. Multiple conditions
   * can be combined using an array.
   *
   * @default stepCountIs(20)
   *
   * @remarks
   * Built-in stop conditions:
   * - `stepCountIs(n)`: Stop after n steps
   * - `tokenUsageIs(n)`: Stop after n tokens
   * - Custom conditions can be created
   *
   * @example
   * ```typescript
   * import { stepCountIs, tokenUsageIs } from 'ai';
   *
   * // Single condition
   * stopWhen: stepCountIs(15)
   *
   * // Multiple conditions (OR logic)
   * stopWhen: [stepCountIs(20), tokenUsageIs(10000)]
   *
   * // Custom condition
   * stopWhen: (result) => result.steps.some(s => s.text.includes('DONE'))
   * ```
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
   * Optional telemetry configuration for monitoring and observability.
   *
   * @experimental This API may change in future releases.
   *
   * @example
   * ```typescript
   * experimental_telemetry: {
   *   isEnabled: true,
   *   recordInputs: true,
   *   recordOutputs: true
   * }
   * ```
   */
  experimental_telemetry?: TelemetrySettings;

  /**
   * Restrict which tools are available without changing types.
   *
   * This allows dynamic tool filtering while preserving TypeScript types
   * for all tools in the result.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   tools: { weather: {...}, calculator: {...}, database: {...} },
   *   // Only allow weather and calculator
   *   activeTools: ['weather', 'calculator']
   * });
   * ```
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
   * Schema for generating structured output.
   *
   * When specified, the agent will generate outputs conforming to this schema
   * in addition to text and tool calls.
   *
   * @example
   * ```typescript
   * import { jsonSchema } from 'ai';
   *
   * output: jsonSchema({
   *   type: 'object',
   *   properties: {
   *     summary: { type: 'string' },
   *     action: { type: 'string', enum: ['approve', 'reject'] }
   *   },
   *   required: ['summary', 'action']
   * })
   * ```
   */
  output?: OUTPUT;

  /**
   * Function to customize settings for each step in the loop.
   *
   * This allows dynamic per-step configuration based on the current state.
   *
   * @example
   * ```typescript
   * prepareStep: async ({ step, stepCount }) => {
   *   // Increase temperature after first step
   *   if (stepCount > 1) {
   *     return { temperature: 0.9 };
   *   }
   *   return {};
   * }
   * ```
   */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
   * Function to repair malformed tool calls.
   *
   * When a tool call fails to parse, this function can attempt to fix it.
   *
   * @experimental This API may change in future releases.
   *
   * @example
   * ```typescript
   * experimental_repairToolCall: async ({ toolCall, error }) => {
   *   // Attempt to fix common JSON errors
   *   try {
   *     const fixed = fixJsonString(toolCall.args);
   *     return { args: fixed };
   *   } catch {
   *     return undefined; // Can't repair, will fail
   *   }
   * }
   * ```
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback invoked after each step completes.
   *
   * This is called for every LLM call in the loop, including intermediate steps.
   * Useful for logging, monitoring, or implementing custom logic between steps.
   *
   * @example
   * ```typescript
   * onStepFinish: async (stepResult) => {
   *   console.log(`Step ${stepResult.stepCount}:`);
   *   console.log(`- Text: ${stepResult.text}`);
   *   console.log(`- Tool calls: ${stepResult.toolCalls.length}`);
   *   console.log(`- Tokens: ${stepResult.usage.totalTokens}`);
   * }
   * ```
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback invoked when all steps are complete.
   *
   * This is called once at the end with the final result and all steps.
   *
   * @example
   * ```typescript
   * onFinish: async ({ text, steps, totalUsage }) => {
   *   console.log(`Agent completed in ${steps.length} steps`);
   *   console.log(`Total tokens used: ${totalUsage.totalTokens}`);
   *   console.log(`Final output: ${text}`);
   *
   *   // Save to database
   *   await saveConversation({ steps, usage: totalUsage });
   * }
   * ```
   */
  onFinish?: ToolLoopAgentOnFinishCallback<NoInfer<TOOLS>>;

  /**
   * Provider-specific options.
   *
   * These options are passed directly to the model provider and enable
   * provider-specific features not exposed in the standard API.
   *
   * @example
   * ```typescript
   * // OpenAI-specific options
   * providerOptions: {
   *   openai: {
   *     user: 'user-123',
   *     parallelToolCalls: false
   *   }
   * }
   * ```
   */
  providerOptions?: ProviderOptions;

  /**
   * Context passed to all tool execute functions.
   *
   * This allows sharing data (like database connections, auth tokens, etc.)
   * across tool calls without global variables.
   *
   * @experimental This API may change in future releases.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   experimental_context: {
   *     db: databaseConnection,
   *     userId: 'user-123'
   *   },
   *   tools: {
   *     saveData: {
   *       parameters: z.object({ data: z.string() }),
   *       execute: async ({ data }, { context }) => {
   *         await context.db.save(context.userId, data);
   *       }
   *     }
   *   }
   * });
   * ```
   */
  experimental_context?: unknown;

  /**
   * Schema for validating custom call options.
   *
   * When specified, call options will be validated against this schema.
   *
   * @example
   * ```typescript
   * type MyOptions = { userId: string; priority: number };
   *
   * callOptionsSchema: z.object({
   *   userId: z.string(),
   *   priority: z.number().min(1).max(5)
   * })
   * ```
   */
  callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>;

  /**
   * Function to prepare/transform call parameters.
   *
   * This powerful hook allows you to:
   * - Implement prompt templates based on call options
   * - Dynamically modify model settings
   * - Add context or transform messages before each agent call
   *
   * @example
   * ```typescript
   * prepareCall: async ({ options, prompt }) => {
   *   const user = await loadUser(options.userId);
   *
   *   return {
   *     instructions: `User: ${user.name} (${user.role})`,
   *     messages: [
   *       { role: 'system', content: `User preferences: ${user.prefs}` },
   *       ...(typeof prompt === 'string' ? [{ role: 'user', content: prompt }] : prompt)
   *     ],
   *     temperature: user.role === 'admin' ? 0.5 : 0.7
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
