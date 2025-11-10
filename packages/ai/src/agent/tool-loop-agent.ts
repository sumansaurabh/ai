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
 * @template CALL_OPTIONS - Custom options type for agent calls. Use `never` if no custom options are needed.
 * @template TOOLS - The set of tools available to the agent. Defaults to an empty object.
 * @template OUTPUT - The output schema type for structured outputs. Use `never` if no structured output is needed.
 *
 * @remarks
 * The ToolLoopAgent implements the standard agent pattern where:
 * 1. The LLM is called with the current conversation state
 * 2. If the LLM requests tool calls, those tools are executed
 * 3. Tool results are added to the conversation
 * 4. The process repeats from step 1
 *
 * The loop continues until one of the following conditions is met:
 * - The LLM returns a finish reason other than 'tool-calls' (e.g., 'stop', 'length')
 * - A tool that is invoked does not have an execute function
 * - A tool call requires user approval (when approval is configured)
 * - A stop condition is met (default: maximum of 20 steps)
 *
 * @example
 * Basic usage with tools:
 * ```typescript
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get current weather for a city',
 *       parameters: z.object({
 *         city: z.string().describe('The city name')
 *       }),
 *       execute: async ({ city }) => {
 *         // Fetch weather data
 *         return { temperature: 72, condition: 'sunny' };
 *       }
 *     }
 *   }
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 * ```
 *
 * @example
 * With custom stop conditions and callbacks:
 * ```typescript
 * import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   stopWhen: [stepCountIs(10), noToolCallsIn(2)],
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber} completed`);
 *   },
 *   onFinish: async (result) => {
 *     console.log(`Total steps: ${result.steps.length}`);
 *   }
 * });
 * ```
 *
 * @example
 * With structured output:
 * ```typescript
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   output: z.object({
 *     summary: z.string(),
 *     keyPoints: z.array(z.string())
 *   })
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'Summarize the key points of quantum computing'
 * });
 *
 * console.log(result.output); // Typed as { summary: string, keyPoints: string[] }
 * ```
 *
 * @see {@link ToolLoopAgentSettings} for all configuration options
 * @see {@link Agent} for the base agent interface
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
   * Set to 'agent-v1' to maintain backwards compatibility as the interface evolves.
   */
  readonly version = 'agent-v1';

  /**
   * Internal storage for agent configuration settings.
   */
  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;

  /**
   * Creates a new ToolLoopAgent instance.
   *
   * @param settings - Configuration settings for the agent
   *
   * @remarks
   * The settings object defines the model, tools, stop conditions, callbacks,
   * and other behavior for the agent. See {@link ToolLoopAgentSettings} for
   * all available options.
   *
   * @example
   * ```typescript
   * const agent = new ToolLoopAgent({
   *   model: openai('gpt-4'),
   *   tools: {
   *     calculator: {
   *       description: 'Perform calculations',
   *       parameters: z.object({ expression: z.string() }),
   *       execute: async ({ expression }) => eval(expression)
   *     }
   *   },
   *   maxOutputTokens: 1000,
   *   temperature: 0.7
   * });
   * ```
   */
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>) {
    this.settings = settings;
  }

  /**
   * The unique identifier of the agent.
   *
   * @returns The agent ID if provided in settings, otherwise `undefined`
   *
   * @remarks
   * The ID can be used for logging, telemetry, or distinguishing between
   * multiple agents in your application.
   */
  get id(): string | undefined {
    return this.settings.id;
  }

  /**
   * The tools that the agent can use during execution.
   *
   * @returns The tool set configured for this agent
   *
   * @remarks
   * Tools are functions that the agent can call to perform actions or retrieve
   * information. Each tool has a name, description, parameter schema, and an
   * execute function.
   */
  get tools(): TOOLS {
    return this.settings.tools as TOOLS;
  }

  /**
   * Prepares the call parameters by merging settings, options, and running prepareCall hook.
   *
   * @param options - The call parameters from the generate or stream method
   * @returns Prepared settings ready for generateText or streamText
   *
   * @remarks
   * This internal method:
   * 1. Merges agent settings with call options
   * 2. Sets default stop condition if not provided (stepCountIs(20))
   * 3. Runs the prepareCall hook if configured
   * 4. Transforms instructions into system prompt format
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
   * @returns A promise that resolves to the complete generation result
   *
   * @remarks
   * This method runs the agent through its tool loop until completion and returns
   * the full result including all steps, tool calls, and the final response.
   *
   * The agent will:
   * 1. Call the LLM with the provided prompt/messages
   * 2. Execute any requested tool calls
   * 3. Continue the loop with tool results
   * 4. Stop when a completion condition is met
   * 5. Return the complete result
   *
   * Use this method when you need the complete result before proceeding, such as
   * when processing the result programmatically or when the full context is needed.
   *
   * @example
   * ```typescript
   * const result = await agent.generate({
   *   prompt: 'What is 15 * 23?'
   * });
   *
   * console.log(result.text); // "345"
   * console.log(result.steps.length); // Number of steps taken
   * console.log(result.toolCalls); // All tool calls made
   * console.log(result.usage); // Token usage information
   * ```
   *
   * @throws Will throw if the model encounters an error or if tool execution fails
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
   * @returns A promise that resolves to a streaming result
   *
   * @remarks
   * This method runs the agent through its tool loop and streams the output as it's
   * generated. The stream includes text deltas, tool calls, and step completions
   * as they occur.
   *
   * Use this method when you want to:
   * - Display results progressively to users
   * - Process output incrementally
   * - Provide real-time feedback during long-running operations
   * - Reduce perceived latency in user interfaces
   *
   * The stream provides multiple async iterables for different types of content:
   * - `textStream`: Text deltas as they're generated
   * - `fullStream`: All events including tool calls and steps
   * - `toUIMessageStream()`: Formatted for UI consumption
   *
   * @example
   * Basic streaming:
   * ```typescript
   * const result = await agent.stream({
   *   prompt: 'Write a short story'
   * });
   *
   * for await (const chunk of result.textStream) {
   *   process.stdout.write(chunk);
   * }
   * ```
   *
   * @example
   * Streaming with full event handling:
   * ```typescript
   * const result = await agent.stream({
   *   messages: [{ role: 'user', content: 'Analyze this data' }]
   * });
   *
   * for await (const event of result.fullStream) {
   *   switch (event.type) {
   *     case 'text-delta':
   *       console.log('Text:', event.textDelta);
   *       break;
   *     case 'tool-call':
   *       console.log('Tool called:', event.toolName);
   *       break;
   *     case 'step-finish':
   *       console.log('Step completed:', event.stepNumber);
   *       break;
   *   }
   * }
   * ```
   *
   * @throws Will throw if the model encounters an error or if tool execution fails
   */
  async stream(
    options: AgentCallParameters<CALL_OPTIONS>,
  ): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
