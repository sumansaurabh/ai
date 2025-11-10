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
 * A tool loop agent that executes tools in an iterative loop until completion.
 *
 * @typeParam CALL_OPTIONS - Type of custom options that can be passed to each agent call.
 *                            Use `never` if no custom options are needed.
 * @typeParam TOOLS - The set of tools available to the agent. Must extend `ToolSet`.
 * @typeParam OUTPUT - The structured output schema. Use `never` if no structured output is needed.
 *
 * @remarks
 * The ToolLoopAgent implements the {@link Agent} interface and provides a complete
 * implementation of multi-step reasoning with tool execution. In each step:
 *
 * 1. The agent calls the LLM with the current context
 * 2. If the LLM requests tool calls, the agent executes them
 * 3. The agent calls the LLM again with the tool results
 * 4. This loop continues until a completion condition is met
 *
 * **The loop stops when:**
 * - A finish reason other than `tool-calls` is returned (e.g., `stop`, `length`)
 * - A tool that is invoked does not have an `execute` function (requires approval)
 * - A tool call needs user approval
 * - A stop condition is met (default: `stepCountIs(20)`)
 *
 * **Key Features:**
 * - Multi-step reasoning with automatic tool execution
 * - Configurable stop conditions
 * - Support for tool approval workflows
 * - Callbacks for monitoring (`onStepFinish`, `onFinish`)
 * - Structured output generation
 * - Streaming and non-streaming modes
 * - Dynamic configuration via `prepareCall` hook
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create a weather agent
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful weather assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get current weather for a location',
 *       parameters: z.object({
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         const response = await fetch(`https://api.weather.com/v1/current?location=${location}`);
 *         return response.json();
 *       },
 *     },
 *   },
 *   onStepFinish: (step) => {
 *     console.log(`Step completed: ${step.stepType}`);
 *   },
 * });
 *
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in Tokyo?',
 * });
 *
 * console.log(result.text);
 * console.log(`Steps taken: ${result.steps.length}`);
 * ```
 *
 * @example
 * ```typescript
 * // Agent with custom call options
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
 *     // Customize based on call options
 *     const user = await getUser(options.options.userId);
 *     return {
 *       ...options,
 *       instructions: `You are helping ${user.name} with ${options.options.context} tasks.`,
 *     };
 *   },
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'Help me',
 *   options: { userId: '123', context: 'work' },
 * });
 * ```
 *
 * @see {@link Agent} for the interface definition
 * @see {@link ToolLoopAgentSettings} for configuration options
 */
export class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
{
  /**
   * The specification version of the agent interface.
   *
   * @remarks
   * Always set to `'agent-v1'` for this implementation.
   */
  readonly version = 'agent-v1';

  /**
   * Internal storage for agent configuration settings.
   *
   * @remarks
   * This property stores all configuration options passed to the constructor,
   * including model, tools, instructions, callbacks, and other settings.
   * It is marked as private to prevent external modification.
   */
  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param settings - Configuration options for the agent
   *
   * @remarks
   * The constructor accepts a comprehensive settings object that configures
   * all aspects of the agent's behavior, including:
   * - The language model to use
   * - Available tools and their configurations
   * - System instructions
   * - Stop conditions
   * - Callbacks for monitoring
   * - Custom call options schema
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   instructions: 'You are a helpful assistant.',
   *   tools: {
   *     calculator: calculatorTool,
   *     search: searchTool,
   *   },
   *   stopWhen: stepCountIs(10),
   *   onStepFinish: (step) => console.log(step),
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * Gets the identifier of the agent.
   *
   * @returns The agent's ID if configured, otherwise `undefined`
   *
   * @remarks
   * The ID is useful for logging, telemetry, and tracking different agent instances.
   * It is set via the `id` property in the constructor settings.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   id: 'customer-support-v1',
   *   model: openai('gpt-4'),
   * });
   *
   * console.log(agent.id); // 'customer-support-v1'
   * ```
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * Gets the tools that the agent can use.
   *
   * @returns The tool set configured for this agent
   *
   * @remarks
   * Returns the tools object that was passed in the constructor settings.
   * This is a readonly property that provides access to the agent's capabilities.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     weather: weatherTool,
   *     calculator: calculatorTool,
   *   },
   * });
   *
   * console.log(Object.keys(agent.tools)); // ['weather', 'calculator']
   * ```
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the parameters for a generateText or streamText call.
   *
   * @param options - The call parameters from the user
   *
   * @returns Prepared settings ready for generateText/streamText
   *
   * @remarks
   * This internal method performs several important transformations:
   *
   * 1. **Merges settings with call options**: Combines the agent's base settings
   *    with the options provided in the specific call
   *
   * 2. **Applies default stop condition**: If no stop condition is specified,
   *    defaults to `stepCountIs(20)` to prevent infinite loops
   *
   * 3. **Calls prepareCall hook**: If a `prepareCall` function is configured,
   *    it is invoked to allow dynamic customization based on call options
   *
   * 4. **Transforms instructions to system prompt**: Converts the `instructions`
   *    field to the `system` field expected by generateText/streamText
   *
   * This method is called internally by both `generate()` and `stream()` methods
   * to ensure consistent parameter preparation.
   *
   * @internal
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
   * Generates an output from the agent (non-streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   *
   * @returns A promise that resolves to the complete generation result
   *
   * @remarks
   * This method executes the agent's tool loop synchronously and returns the complete
   * result once all processing is done. The agent will:
   *
   * 1. Call the LLM with the provided prompt/messages
   * 2. Execute any requested tool calls
   * 3. Continue the loop with tool results
   * 4. Repeat until a stop condition is met
   * 5. Return the final result with all steps, tool calls, and usage information
   *
   * For real-time streaming of results, use the {@link stream} method instead.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is the weather in Tokyo and Paris?',
   * });
   *
   * console.log(result.text);
   * console.log(`Tool calls made: ${result.toolCalls?.length ?? 0}`);
   * console.log(`Steps taken: ${result.steps.length}`);
   * console.log(`Tokens used: ${result.usage.totalTokens}`);
   * ```
   *
   * @see {@link GenerateTextResult} for result details
   * @see {@link stream} for streaming alternative
   */
  async generate(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }

  /**
   * Streams an output from the agent (streaming).
   *
   * @param options - The call parameters including prompt/messages and optional custom options
   *
   * @returns A promise that resolves to a streaming result
   *
   * @remarks
   * This method executes the agent's tool loop and streams results in real-time,
   * allowing you to display output as it is generated. This provides a better
   * user experience for long-running operations.
   *
   * The stream includes:
   * - Text deltas as they are generated
   * - Tool call events when tools are invoked
   * - Tool result events when tools complete
   * - Step completion events
   * - Final completion event
   *
   * You can consume the stream in multiple ways:
   * - `textStream`: Only text chunks
   * - `fullStream`: All events (text, tool calls, tool results, etc.)
   * - `toUIMessageStream()`: Convert to UI message format
   *
   * @example
   * ```typescript
   * // Stream text chunks
   * const result = await agent.stream({
   *   prompt: 'Write a story about a robot',
   * });
   *
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   *
   * // Stream all events
   * const result2 = await agent.stream({
   *   prompt: 'Analyze this data',
   * });
   *
   * for await (const event of result2.fullStream) {
   *   switch (event.type) {
   *     case 'text-delta':
   *       process.stdout.write(event.textDelta);
   *       break;
   *     case 'tool-call':
   *       console.log(`Calling tool: ${event.toolName}`);
   *       break;
   *     case 'tool-result':
   *       console.log(`Tool result:`, event.result);
   *       break;
   *     case 'step-finish':
   *       console.log(`Step ${event.stepType} completed`);
   *       break;
   *   }
   * }
   * ```
   *
   * @see {@link StreamTextResult} for result details
   * @see {@link generate} for non-streaming alternative
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
