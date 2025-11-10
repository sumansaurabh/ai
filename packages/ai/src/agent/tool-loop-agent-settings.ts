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
 * Configuration options for creating a {@link ToolLoopAgent}.
 *
 * @typeParam CALL_OPTIONS - Type of custom options that can be passed to each agent call.
 *                            Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Must extend `ToolSet`.
 * @typeParam OUTPUT - The structured output schema. Use `never` if no structured output is needed.
 *
 * @remarks
 * This type extends {@link CallSettings} and provides comprehensive configuration for agent behavior,
 * including model selection, tool configuration, stop conditions, callbacks, and advanced features.
 *
 * **Configuration Categories:**
 *
 * 1. **Identity & Instructions**
 *    - `id`: Agent identifier for logging/telemetry
 *    - `instructions`: System instructions/prompt
 *
 * 2. **Core Configuration**
 *    - `model`: The language model to use (required)
 *    - `tools`: Available tools for the agent
 *    - `toolChoice`: Tool selection strategy
 *
 * 3. **Control Flow**
 *    - `stopWhen`: Conditions for stopping generation
 *    - `activeTools`: Limit available tools dynamically
 *
 * 4. **Output Configuration**
 *    - `output`: Structured output schema
 *
 * 5. **Hooks & Callbacks**
 *    - `prepareStep`: Customize settings per step
 *    - `prepareCall`: Customize settings per call
 *    - `onStepFinish`: Monitor each step
 *    - `onFinish`: Monitor completion
 *
 * 6. **Model Parameters** (from CallSettings)
 *    - `maxOutputTokens`, `temperature`, `topP`, `topK`
 *    - `presencePenalty`, `frequencyPenalty`
 *    - `stopSequences`, `seed`, `headers`
 *
 * 7. **Advanced Features**
 *    - `experimental_telemetry`: Telemetry configuration
 *    - `experimental_repairToolCall`: Tool call repair function
 *    - `experimental_context`: Context passed to tools
 *    - `providerOptions`: Provider-specific options
 *    - `callOptionsSchema`: Schema for call options validation
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Basic configuration
 * const basicAgent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant.',
 * });
 *
 * // With tools
 * const toolAgent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a weather assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       },
 *     },
 *   },
 *   toolChoice: 'auto',
 * });
 *
 * // With callbacks and stop conditions
 * const monitoredAgent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   stopWhen: stepCountIs(10),
 *   onStepFinish: (step) => {
 *     console.log(`Step ${step.stepType}: ${step.text}`);
 *   },
 *   onFinish: (event) => {
 *     console.log(`Completed in ${event.steps.length} steps`);
 *     console.log(`Total tokens: ${event.totalUsage.totalTokens}`);
 *   },
 * });
 *
 * // With custom call options
 * type MyOptions = { userId: string; context: string };
 * const customAgent = new ToolLoopAgent<MyOptions, typeof tools>({
 *   model: openai('gpt-4'),
 *   tools,
 *   callOptionsSchema: z.object({
 *     userId: z.string(),
 *     context: z.string(),
 *   }),
 *   prepareCall: async (options) => {
 *     const user = await getUser(options.options.userId);
 *     return {
 *       ...options,
 *       instructions: `You are helping ${user.name}.`,
 *     };
 *   },
 * });
 * ```
 *
 * @see {@link ToolLoopAgent} for the agent implementation
 * @see {@link CallSettings} for model parameter details
 */
export type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> = CallSettings & {
  /**
   * Optional identifier for the agent.
   *
   * @remarks
   * Useful for logging, telemetry, debugging, and tracking different agent instances.
   * This ID can be accessed via the `agent.id` property.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   id: 'customer-support-agent-v1',
   *   model: openai('gpt-4'),
   * });
   *
   * console.log(agent.id); // 'customer-support-agent-v1'
   * ```
   */
  id?: string;

  /**
   * System instructions for the agent.
   *
   * @remarks
   * These instructions are sent as the system message to the LLM and define
   * the agent's behavior, personality, and capabilities. They persist across
   * all steps in the tool loop.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   instructions: `
   *     You are a helpful customer support agent.
   *     - Always be polite and professional
   *     - Use tools to look up customer information
   *     - Escalate complex issues to human agents
   *   `,
   * });
   * ```
   */
  instructions?: string;

  /**
   * The language model to use for the agent.
   *
   * @remarks
   * This is the only required setting. The model must support the features
   * you intend to use (e.g., tool calling, structured output).
   *
   * @example
   * ```typescript
   * import { openai } from '@ai-sdk/openai';
   * import { anthropic } from '@ai-sdk/anthropic';
   *
   * // OpenAI
   * const agent1 = new ToolLoopAgent({
   *   model: openai('gpt-4-turbo'),
   * });
   *
   * // Anthropic
   * const agent2 = new ToolLoopAgent({
   *   model: anthropic('claude-3-5-sonnet-20241022'),
   * });
   * ```
   */
  model: LanguageModel;

  /**
   * The tools that the model can call.
   *
   * @remarks
   * Tools enable the agent to perform actions like fetching data, making API calls,
   * or executing computations. Each tool must have:
   * - `description`: What the tool does
   * - `parameters`: Zod schema for parameters
   * - `execute` (optional): Function to execute the tool
   *
   * If `execute` is not provided, the tool call will require user approval.
   *
   * The model needs to support calling tools for this feature to work.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     getWeather: {
   *       description: 'Get current weather for a location',
   *       parameters: z.object({
   *         location: z.string(),
   *         unit: z.enum(['celsius', 'fahrenheit']).optional(),
   *       }),
   *       execute: async ({ location, unit = 'celsius' }) => {
   *         const response = await fetch(`https://api.weather.com/...`);
   *         return response.json();
   *       },
   *     },
   *     sendEmail: {
   *       description: 'Send an email',
   *       parameters: z.object({
   *         to: z.string().email(),
   *         subject: z.string(),
   *         body: z.string(),
   *       }),
   *       // No execute - requires approval
   *     },
   *   },
   * });
   * ```
   */
  tools?: TOOLS;

  /**
   * The tool choice strategy.
   *
   * @remarks
   * Controls how the model selects tools to call:
   * - `'auto'`: Model decides whether to call tools (default)
   * - `'required'`: Model must call at least one tool
   * - `'none'`: Model cannot call tools
   * - `{ type: 'tool', toolName: 'name' }`: Force specific tool
   *
   * @defaultValue `'auto'`
   *
   * @example
   * ```typescript
   * // Auto selection (default)
   * const agent1 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   toolChoice: 'auto',
   * });
   *
   * // Require tool use
   * const agent2 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   toolChoice: 'required',
   * });
   *
   * // Force specific tool
   * const agent3 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   toolChoice: { type: 'tool', toolName: 'getWeather' },
   * });
   * ```
   */
  toolChoice?: ToolChoice<NoInfer<TOOLS>>;

  /**
   * Condition(s) for stopping the generation when there are tool results in the last step.
   *
   * @remarks
   * Stop conditions determine when the agent should stop executing the tool loop.
   * When the condition is an array, any of the conditions can be met to stop the generation.
   *
   * Common stop conditions:
   * - `stepCountIs(n)`: Stop after n steps
   * - `noToolCallsInLastStep()`: Stop when no tools are called
   * - `finishReasonIs('stop')`: Stop on specific finish reason
   * - Custom conditions: Implement your own logic
   *
   * @defaultValue `stepCountIs(20)`
   *
   * @example
   * ```typescript
   * import { stepCountIs, noToolCallsInLastStep } from 'ai';
   *
   * // Single condition
   * const agent1 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   stopWhen: stepCountIs(10),
   * });
   *
   * // Multiple conditions (OR logic)
   * const agent2 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   stopWhen: [
   *     stepCountIs(15),
   *     noToolCallsInLastStep(),
   *   ],
   * });
   *
   * // Custom condition
   * const agent3 = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   stopWhen: ({ steps }) => {
   *     const totalTokens = steps.reduce((sum, s) => sum + s.usage.totalTokens, 0);
   *     return totalTokens > 10000; // Stop if total tokens exceed 10k
   *   },
   * });
   * ```
   */
  stopWhen?:
    | StopCondition<NoInfer<TOOLS>>
    | Array<StopCondition<NoInfer<TOOLS>>>;

  /**
   * Optional telemetry configuration (experimental).
   *
   * @remarks
   * Enables collection of telemetry data for monitoring and debugging.
   * This is an experimental feature and may change in future releases.
   *
   * @experimental
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   experimental_telemetry: {
   *     isEnabled: true,
   *     functionId: 'my-agent',
   *   },
   * });
   * ```
   */
  experimental_telemetry?: TelemetrySettings;

  /**
   * Limits the tools that are available for the model to call without
   * changing the tool call and result types in the result.
   *
   * @remarks
   * This allows you to dynamically restrict which tools the agent can use
   * while maintaining type safety. Useful for:
   * - Role-based access control
   * - Context-specific tool availability
   * - Progressive tool enablement
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     weather: weatherTool,
   *     calendar: calendarTool,
   *     email: emailTool,
   *     database: databaseTool,
   *   },
   *   // Only enable weather and calendar
   *   activeTools: ['weather', 'calendar'],
   * });
   *
   * // Or dynamically in prepareCall
   * const dynamicAgent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: allTools,
   *   prepareCall: async (options) => {
   *     const user = await getUser(options.options.userId);
   *     const activeTools = user.role === 'admin'
   *       ? Object.keys(allTools)
   *       : ['weather', 'calendar'];
   *     return { ...options, activeTools };
   *   },
   * });
   * ```
   */
  activeTools?: Array<keyof NoInfer<TOOLS>>;

  /**
   * Optional specification for generating structured outputs.
   *
   * @remarks
   * Enables the agent to generate outputs that conform to a specific schema.
   * The output will be validated against this schema and typed accordingly.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   output: z.object({
   *     summary: z.string(),
   *     sentiment: z.enum(['positive', 'negative', 'neutral']),
   *     keyPoints: z.array(z.string()),
   *     confidence: z.number().min(0).max(1),
   *   }),
   * });
   *
   * const result = await agent.generate({
   *   prompt: 'Analyze this customer review: ...',
   * });
   *
   * // result.output is typed and validated
   * console.log(result.output.summary);
   * console.log(result.output.sentiment);
   * ```
   */
  output?: OUTPUT;

  /**
   * Optional function that you can use to provide different settings for each step.
   *
   * @remarks
   * This hook is called before each LLM invocation in the tool loop, allowing you
   * to customize settings dynamically based on the current state. Useful for:
   * - Adjusting temperature based on step number
   * - Changing instructions based on tool results
   * - Modifying active tools per step
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   prepareStep: async ({ step, steps }) => {
   *     // Increase temperature for later steps to encourage creativity
   *     const temperature = 0.7 + (steps.length * 0.05);
   *
   *     // Disable certain tools after 5 steps
   *     const activeTools = steps.length > 5
   *       ? ['weather', 'calculator']
   *       : undefined;
   *
   *     return { temperature, activeTools };
   *   },
   * });
   * ```
   */
  prepareStep?: PrepareStepFunction<NoInfer<TOOLS>>;

  /**
   * A function that attempts to repair a tool call that failed to parse.
   *
   * @remarks
   * This experimental function is called when a tool call fails to parse,
   * giving you a chance to fix the arguments before execution. Useful for:
   * - Handling common LLM mistakes
   * - Applying default values
   * - Transforming argument formats
   *
   * @experimental
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   experimental_repairToolCall: async ({ toolCall, tools, error }) => {
   *     // Try to fix common issues
   *     if (toolCall.toolName === 'getWeather') {
   *       try {
   *         const args = JSON.parse(toolCall.args);
   *         // Fix missing unit parameter
   *         if (!args.unit) {
   *           args.unit = 'celsius';
   *         }
   *         return JSON.stringify(args);
   *       } catch {
   *         return toolCall.args;
   *       }
   *     }
   *     return toolCall.args;
   *   },
   * });
   * ```
   */
  experimental_repairToolCall?: ToolCallRepairFunction<NoInfer<TOOLS>>;

  /**
   * Callback that is called when each step (LLM call) is finished, including intermediate steps.
   *
   * @remarks
   * This callback provides visibility into each step of the agent's execution.
   * Useful for:
   * - Logging and debugging
   * - Progress tracking
   * - Analytics and monitoring
   * - Custom validation
   *
   * The callback receives a {@link StepResult} object containing:
   * - `stepType`: Type of step ('initial' or 'continue')
   * - `text`: Generated text
   * - `toolCalls`: Tool calls made in this step
   * - `toolResults`: Tool execution results
   * - `usage`: Token usage for this step
   * - `finishReason`: Why this step finished
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   onStepFinish: async (step) => {
   *     console.log(`\n--- Step ${step.stepType} ---`);
   *     console.log('Text:', step.text);
   *     console.log('Tool calls:', step.toolCalls?.length ?? 0);
   *     console.log('Tokens:', step.usage.totalTokens);
   *     console.log('Finish reason:', step.finishReason);
   *
   *     // Log to analytics
   *     await analytics.track('agent_step', {
   *       stepType: step.stepType,
   *       toolCalls: step.toolCalls?.length ?? 0,
   *       tokens: step.usage.totalTokens,
   *     });
   *   },
   * });
   * ```
   *
   * @see {@link ToolLoopAgentOnStepFinishCallback} for callback type details
   */
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<NoInfer<TOOLS>>;

  /**
   * Callback that is called when all steps are finished and the response is complete.
   *
   * @remarks
   * This callback is invoked once at the end of agent execution, providing
   * aggregated information about all steps. Useful for:
   * - Final logging and analytics
   * - Cost calculation
   * - Result storage
   * - Performance monitoring
   *
   * The callback receives an event object containing:
   * - All properties from the final step
   * - `steps`: Array of all step results
   * - `totalUsage`: Aggregated token usage across all steps
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: myTools,
   *   onFinish: async (event) => {
   *     console.log('\n=== Agent Completed ===');
   *     console.log('Total steps:', event.steps.length);
   *     console.log('Total tokens:', event.totalUsage.totalTokens);
   *     console.log('Final text:', event.text);
   *
   *     // Calculate cost
   *     const cost = calculateCost(event.totalUsage);
   *     console.log('Estimated cost:', cost);
   *
   *     // Store in database
   *     await db.agentRuns.create({
   *       agentId: agent.id,
   *       steps: event.steps.length,
   *       usage: event.totalUsage,
   *       result: event.text,
   *       cost,
   *       timestamp: new Date(),
   *     });
   *   },
   * });
   * ```
   *
   * @see {@link ToolLoopAgentOnFinishCallback} for callback type details
   */
  onFinish?: ToolLoopAgentOnFinishCallback<NoInfer<TOOLS>>;

  /**
   * Additional provider-specific options.
   *
   * @remarks
   * These options are passed through to the provider from the AI SDK and enable
   * provider-specific functionality that can be fully encapsulated in the provider.
   *
   * Check your provider's documentation for available options.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   providerOptions: {
   *     openai: {
   *       user: 'user-123',
   *       logitBias: { '50256': -100 },
   *     },
   *   },
   * });
   * ```
   */
  providerOptions?: ProviderOptions;

  /**
   * Context that is passed into tool calls.
   *
   * @remarks
   * This context is available in the tool's `execute` function as the second parameter.
   * Useful for passing:
   * - Database connections
   * - API clients
   * - User information
   * - Configuration
   *
   * **Note:** This is an experimental feature and can break in patch releases.
   *
   * @defaultValue `undefined`
   *
   * @experimental
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     getUserData: {
   *       description: 'Get user data from database',
   *       parameters: z.object({ userId: z.string() }),
   *       execute: async ({ userId }, { context }) => {
   *         // Access context
   *         const db = context.database;
   *         const apiKey = context.apiKey;
   *         const user = await db.users.findById(userId);
   *         return user;
   *       },
   *     },
   *   },
   *   experimental_context: {
   *     database: myDatabase,
   *     apiKey: process.env.API_KEY,
   *     currentUser: currentUser,
   *   },
   * });
   * ```
   */
  experimental_context?: unknown;

  /**
   * The schema for validating call options.
   *
   * @remarks
   * When you define custom call options (via the `CALL_OPTIONS` type parameter),
   * you can provide a Zod schema to validate them. This ensures type safety and
   * runtime validation of the options passed to `generate()` or `stream()`.
   *
   * @example
   * ```typescript
   * import { z } from 'zod';
   *
   * type MyOptions = {
   *   userId: string;
   *   context: 'work' | 'personal';
   *   priority?: number;
   * };
   *
   * const agent = new ToolLoopAgent<MyOptions, typeof tools>({
   *   model: openai('gpt-4'),
   *   tools,
   *   callOptionsSchema: z.object({
   *     userId: z.string().min(1),
   *     context: z.enum(['work', 'personal']),
   *     priority: z.number().min(1).max(10).optional(),
   *   }),
   * });
   *
   * // Valid call
   * await agent.generate({
   *   prompt: 'Help me',
   *   options: {
   *     userId: '123',
   *     context: 'work',
   *     priority: 5,
   *   },
   * });
   *
   * // Invalid call - will throw validation error
   * await agent.generate({
   *   prompt: 'Help me',
   *   options: {
   *     userId: '',  // Too short
   *     context: 'invalid',  // Not in enum
   *   },
   * });
   * ```
   */
  callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>;

  /**
   * Prepare the parameters for the generateText or streamText call.
   *
   * @remarks
   * This hook is called once at the beginning of each agent invocation (before the tool loop starts),
   * allowing you to customize settings based on call options. This is different from `prepareStep`,
   * which is called before each LLM invocation within the loop.
   *
   * Useful for:
   * - Dynamic instructions based on user context
   * - User-specific tool configuration
   * - Role-based access control
   * - Template-based prompts
   *
   * The function receives the merged settings and call options, and should return
   * the modified settings to use for this agent invocation.
   *
   * @example
   * ```typescript
   * type MyOptions = {
   *   userId: string;
   *   context: 'work' | 'personal';
   * };
   *
   * const agent = new ToolLoopAgent<MyOptions, typeof tools>({
   *   model: openai('gpt-4'),
   *   tools,
   *   callOptionsSchema: z.object({
   *     userId: z.string(),
   *     context: z.enum(['work', 'personal']),
   *   }),
   *   prepareCall: async (options) => {
   *     // Fetch user data
   *     const user = await getUser(options.options.userId);
   *
   *     // Customize instructions based on context
   *     const instructions = options.options.context === 'work'
   *       ? `You are helping ${user.name} with work tasks. Be professional and concise.`
   *       : `You are helping ${user.name} with personal tasks. Be friendly and helpful.`;
   *
   *     // Limit tools based on user role
   *     const activeTools = user.role === 'admin'
   *       ? Object.keys(options.tools)
   *       : ['weather', 'calculator'];
   *
   *     return {
   *       ...options,
   *       instructions,
   *       activeTools,
   *       temperature: options.options.context === 'personal' ? 0.8 : 0.5,
   *     };
   *   },
   * });
   *
   * await agent.generate({
   *   prompt: 'Help me with my task',
   *   options: { userId: '123', context: 'work' },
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
