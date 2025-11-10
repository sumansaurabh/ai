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
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @template TOOLS - The set of tools available to the agent. Defaults to an empty object.
 * @template OUTPUT - The output schema type for structured outputs. Use `never` if no structured output is needed.
 *
 * @remarks
 * This type extends {@link CallSettings} and includes all standard model parameters
 * (temperature, maxTokens, etc.) plus agent-specific configuration like tools,
 * stop conditions, and lifecycle callbacks.
 *
 * @example
 * Basic configuration:
 * ```typescript
 * import { ToolLoopAgentSettings } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant',
 *   tools: {
 *     calculator: {
 *       description: 'Perform calculations',
 *       parameters: z.object({ expression: z.string() }),
 *       execute: async ({ expression }) => eval(expression)
 *     }
 *   },
 *   temperature: 0.7,
 *   maxOutputTokens: 1000
 * };
 * ```
 *
 * @example
 * With stop conditions and callbacks:
 * ```typescript
 * import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';
 *
 * const settings: ToolLoopAgentSettings = {
 *   model: openai('gpt-4'),
 *   stopWhen: [stepCountIs(10), noToolCallsIn(2)],
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber}: ${step.text}`);
 *   },
 *   onFinish: async (result) => {
 *     console.log(`Completed in ${result.steps.length} steps`);
 *     console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
 *   }
 * };
 * ```
 *
 * @see {@link ToolLoopAgent} for usage examples
 * @see {@link CallSettings} for inherited model parameters
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * The unique identifier of the agent.
   *
   * @remarks
   * Used for logging, telemetry, and distinguishing between multiple agents.
   * If not provided, the agent will have an undefined ID.
   *
   * @example
   * ```typescript
   * const settings = {
   *   id: 'customer-support-agent',
   *   model: openai('gpt-4')
   * };
   * ```
   */
  id?: string;

  /**
   * System instructions that define the agent's behavior and personality.
   *
   * @remarks
   * Instructions are converted to a system message and prepended to the conversation.
   * Use this to define the agent's role, capabilities, constraints, and response style.
   *
   * @example
   * ```typescript
   * const settings = {
   *   instructions: `You are a helpful coding assistant.
   *     - Always provide code examples
   *     - Explain your reasoning
   *     - Use TypeScript when possible`,
   *   model: openai('gpt-4')
   * };
   * ```
   */
  instructions?: string;

  /**
   * The language model to use for generation.
   *
   * @remarks
   * This is a required field. The model must support the features you're using
   * (e.g., tool calling if you provide tools, structured output if you specify an output schema).
   *
   * @example
   * ```typescript
   * import { openai } from '@ai-sdk/openai';
   * import { anthropic } from '@ai-sdk/anthropic';
   *
   * // OpenAI model
   * const settings1 = { model: openai('gpt-4-turbo') };
   *
   * // Anthropic model
   * const settings2 = { model: anthropic('claude-3-opus-20240229') };
   * ```
   */
  model: LanguageModel;

  /**
   * The tools that the model can call during execution.
   *
   * @remarks
   * Tools are functions that extend the agent's capabilities. Each tool must have:
   * - A description explaining what it does
   * - A parameter schema (using Zod or JSON Schema)
   * - An execute function that performs the action
   *
   * The model must support tool calling for this feature to work.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: {
   *     getWeather: {
   *       description: 'Get current weather for a location',
   *       parameters: z.object({
   *         city: z.string().describe('City name'),
   *         units: z.enum(['celsius', 'fahrenheit']).optional()
   *       }),
   *       execute: async ({ city, units = 'celsius' }) => {
   *         const data = await fetchWeather(city, units);
   *         return data;
   *       }
   *     },
   *     searchWeb: {
   *       description: 'Search the web for information',
   *       parameters: z.object({
   *         query: z.string()
   *       }),
   *       execute: async ({ query }) => {
   *         return await webSearch(query);
   *       }
   *     }
   *   }
   * };
   * ```
   */
  tools?: TOOLS;

  /**
   * The tool choice strategy that controls how the model selects tools.
   *
   * @remarks
   * Options:
   * - `'auto'` (default): Model decides whether to call tools
   * - `'required'`: Model must call at least one tool
   * - `'none'`: Model cannot call any tools
   * - `{ type: 'tool', toolName: 'name' }`: Model must call the specified tool
   *
   * @default 'auto'
   *
   * @example
   * ```typescript
   * // Let model decide
   * const settings1 = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   toolChoice: 'auto'
   * };
   *
   * // Force tool usage
   * const settings2 = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   toolChoice: 'required'
   * };
   *
   * // Force specific tool
   * const settings3 = {
   *   model: openai('gpt-4'),
   *   tools: { calculator: ... },
   *   toolChoice: { type: 'tool', toolName: 'calculator' }
   * };
   * ```
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
   * Condition(s) for stopping the agent's execution loop.
   *
   * @remarks
   * The agent will stop when any of the specified conditions are met.
   * Common stop conditions include:
   * - `stepCountIs(n)`: Stop after n steps
   * - `noToolCallsIn(n)`: Stop if no tool calls in last n steps
   * - Custom conditions based on tool results or other criteria
   *
   * @default stepCountIs(20)
   *
   * @example
   * ```typescript
   * import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';
   *
   * // Stop after 10 steps
   * const settings1 = {
   *   model: openai('gpt-4'),
   *   stopWhen: stepCountIs(10)
   * };
   *
   * // Stop after 15 steps OR if no tool calls in last 2 steps
   * const settings2 = {
   *   model: openai('gpt-4'),
   *   stopWhen: [stepCountIs(15), noToolCallsIn(2)]
   * };
   *
   * // Custom condition
   * const settings3 = {
   *   model: openai('gpt-4'),
   *   stopWhen: (result) => {
   *     return result.text.includes('DONE');
   *   }
   * };
   * ```
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
   * Optional telemetry configuration for monitoring and observability.
   *
   * @remarks
   * Experimental feature that may change in future releases.
   * Enables tracking of agent execution metrics, performance, and behavior.
   *
   * @experimental
   */
  experimental_telemetry?: TelemetrySettings;

  /**
   * Limits which tools are available for the model to call.
   *
   * @remarks
   * This allows you to dynamically restrict tool availability without changing
   * the tool definitions or result types. Useful for:
   * - Conditional tool access based on user permissions
   * - A/B testing different tool combinations
   * - Gradually rolling out new tools
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: {
   *     readFile: { ... },
   *     writeFile: { ... },
   *     deleteFile: { ... }
   *   },
   *   // Only allow read operations
   *   activeTools: ['readFile']
   * };
   * ```
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
   * Schema for generating structured outputs.
   *
   * @remarks
   * When provided, the agent will generate output that conforms to this schema.
   * The model must support structured output generation (e.g., OpenAI's JSON mode,
   * Anthropic's tool use for structured output).
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * const settings = {
   *   model: openai('gpt-4'),
   *   output: z.object({
   *     title: z.string(),
   *     summary: z.string(),
   *     tags: z.array(z.string()),
   *     sentiment: z.enum(['positive', 'negative', 'neutral'])
   *   })
   * };
   *
   * const result = await agent.generate({ prompt: 'Analyze this article...' });
   * console.log(result.output); // Typed and validated
   * ```
   */
  output?: OUTPUT;

  /**
   * Function to customize settings for each step in the agent loop.
   *
   * @remarks
   * Called before each LLM invocation, allowing you to:
   * - Adjust parameters based on previous steps
   * - Modify tool availability dynamically
   * - Implement adaptive strategies
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   prepareStep: async ({ stepNumber, previousSteps }) => {
   *     // Increase temperature for later steps
   *     if (stepNumber > 5) {
   *       return { temperature: 0.9 };
   *     }
   *     return {};
   *   }
   * };
   * ```
   */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
   * Function to repair tool calls that failed to parse.
   *
   * @remarks
   * Experimental feature that attempts to fix malformed tool calls before
   * they're executed. Useful for handling edge cases in model output.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   experimental_repairToolCall: async ({ toolCall, error }) => {
   *     // Attempt to fix common issues
   *     if (error.message.includes('missing field')) {
   *       return { ...toolCall, args: { ...toolCall.args, missingField: 'default' } };
   *     }
   *     return toolCall;
   *   }
   * };
   * ```
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback invoked after each step (LLM call) completes.
   *
   * @remarks
   * Called for every step in the agent loop, including intermediate steps.
   * Useful for:
   * - Logging and monitoring
   * - Progress updates
   * - Debugging
   * - Custom metrics collection
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   onStepFinish: async (step) => {
   *     console.log(`Step ${step.stepNumber}:`);
   *     console.log(`  Text: ${step.text}`);
   *     console.log(`  Tool calls: ${step.toolCalls.length}`);
   *     console.log(`  Tokens: ${step.usage.totalTokens}`);
   *
   *     // Log to monitoring service
   *     await analytics.track('agent_step', {
   *       stepNumber: step.stepNumber,
   *       tokenCount: step.usage.totalTokens
   *     });
   *   }
   * };
   * ```
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback invoked when all steps are finished and the response is complete.
   *
   * @remarks
   * Called once at the end of agent execution with the final result and
   * aggregated information from all steps. Useful for:
   * - Final logging and analytics
   * - Cost tracking
   * - Performance monitoring
   * - Cleanup operations
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   onFinish: async (result) => {
   *     console.log(`Agent completed in ${result.steps.length} steps`);
   *     console.log(`Total tokens used: ${result.totalUsage.totalTokens}`);
   *     console.log(`Final response: ${result.text}`);
   *
   *     // Track costs
   *     const cost = calculateCost(result.totalUsage);
   *     await billing.recordUsage(cost);
   *
   *     // Store conversation
   *     await db.saveConversation({
   *       steps: result.steps,
   *       finalText: result.text,
   *       usage: result.totalUsage
   *     });
   *   }
   * };
   * ```
   */
  onFinish?: ToolLoopAgentOnFinishCallback<NoInfer<TOOLS>>;

  /**
   * Additional provider-specific options.
   *
   * @remarks
   * These options are passed directly to the model provider and enable
   * provider-specific functionality that can be fully encapsulated in the provider.
   * Refer to your provider's documentation for available options.
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   providerOptions: {
   *     openai: {
   *       user: 'user-123',
   *       logitBias: { '50256': -100 }
   *     }
   *   }
   * };
   * ```
   */
  providerOptions?: ProviderOptions;

  /**
   * Context object passed to tool execute functions.
   *
   * @remarks
   * Experimental feature that allows passing shared context (like database connections,
   * API clients, user information) to all tool executions without including it in
   * tool parameters.
   *
   * @experimental
   * @default undefined
   *
   * @example
   * ```typescript
   * const settings = {
   *   model: openai('gpt-4'),
   *   experimental_context: {
   *     db: databaseConnection,
   *     userId: 'user-123',
   *     apiKey: process.env.API_KEY
   *   },
   *   tools: {
   *     saveData: {
   *       description: 'Save data to database',
   *       parameters: z.object({ data: z.string() }),
   *       execute: async ({ data }, { db, userId }) => {
   *         // Access context in tool execution
   *         await db.save({ userId, data });
   *       }
   *     }
   *   }
   * };
   * ```
   */
  experimental_context?: unknown;

  /**
   * Schema for validating custom call options.
   *
   * @remarks
   * When using custom call options (CALL_OPTIONS template parameter),
   * provide a schema to validate options passed to generate() or stream().
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * type MyCallOptions = {
   *   userTier: 'free' | 'premium';
   *   maxSteps: number;
   * };
   *
   * const settings: ToolLoopAgentSettings<MyCallOptions> = {
   *   model: openai('gpt-4'),
   *   callOptionsSchema: z.object({
   *     userTier: z.enum(['free', 'premium']),
   *     maxSteps: z.number().min(1).max(20)
   *   })
   * };
   * ```
   */
  callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>;

  /**
   * Function to prepare and customize parameters before each agent call.
   *
   * @remarks
   * Called before generate() or stream() execution, allowing you to:
   * - Transform call options into agent settings
   * - Implement templating based on options
   * - Dynamically adjust model, tools, or parameters
   * - Add conditional logic based on input
   *
   * This is particularly useful when using custom call options to create
   * flexible agent behaviors.
   *
   * @example
   * ```typescript
   * type CallOptions = {
   *   userTier: 'free' | 'premium';
   *   language: string;
   * };
   *
   * const settings: ToolLoopAgentSettings<CallOptions> = {
   *   model: openai('gpt-4'),
   *   tools: { ... },
   *   prepareCall: async (options) => {
   *     const { userTier, language } = options.options;
   *
   *     return {
   *       ...options,
   *       // Adjust based on user tier
   *       maxOutputTokens: userTier === 'premium' ? 4000 : 1000,
   *       stopWhen: stepCountIs(userTier === 'premium' ? 20 : 5),
   *       // Add language-specific instructions
   *       instructions: `You are a helpful assistant. Respond in ${language}.`,
   *       // Conditionally enable tools
   *       activeTools: userTier === 'premium'
   *         ? ['tool1', 'tool2', 'tool3']
   *         : ['tool1']
   *     };
   *   }
   * };
   *
   * // Usage
   * const result = await agent.generate({
   *   prompt: 'Hello',
   *   options: { userTier: 'premium', language: 'Spanish' }
   * });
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
