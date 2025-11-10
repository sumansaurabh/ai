import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function type for monitoring agent completion.
 *
 * @typeParam TOOLS - The set of tools available to the agent. Must extend `ToolSet`.
 *
 * @param event - The completion event containing final step result and aggregated data
 *
 * @returns A promise that resolves when the callback completes, or void for synchronous callbacks
 *
 * @remarks
 * This callback is invoked once when the agent completes all steps and the response is final.
 * It provides aggregated information about the entire agent execution and is useful for:
 *
 * - **Final Logging**: Record complete agent execution details
 * - **Cost Calculation**: Calculate total cost based on aggregated token usage
 * - **Result Storage**: Save final results to database
 * - **Performance Monitoring**: Track execution time and efficiency
 * - **Analytics**: Collect metrics about overall agent behavior
 * - **Notifications**: Send completion notifications or alerts
 *
 * The callback receives an event object that extends {@link StepResult} with additional properties:
 *
 * **From the final step:**
 * - `stepType`: Type of the final step
 * - `text`: Final generated text
 * - `toolCalls`: Tool calls from the final step
 * - `toolResults`: Tool results from the final step
 * - `usage`: Token usage for the final step only
 * - `finishReason`: Why the agent stopped
 * - `warnings`: Any warnings from the final step
 *
 * **Aggregated data:**
 * - `steps`: Array of all {@link StepResult} objects from the entire execution
 * - `totalUsage`: Aggregated token usage across all steps, including:
 *   - `promptTokens`: Total prompt tokens used
 *   - `completionTokens`: Total completion tokens generated
 *   - `totalTokens`: Sum of prompt and completion tokens
 *
 * **Important Notes:**
 * - The callback can be async (return a Promise) or sync (return void)
 * - Errors thrown in the callback will propagate but won't affect the agent result
 * - This is called only once per agent invocation
 * - For per-step monitoring, use {@link ToolLoopAgentOnStepFinishCallback} instead
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     // Log completion summary
 *     console.log('\n=== Agent Completed ===');
 *     console.log('Total steps:', event.steps.length);
 *     console.log('Final text:', event.text);
 *     console.log('Finish reason:', event.finishReason);
 *
 *     // Log token usage
 *     console.log('\nToken Usage:');
 *     console.log('  Prompt tokens:', event.totalUsage.promptTokens);
 *     console.log('  Completion tokens:', event.totalUsage.completionTokens);
 *     console.log('  Total tokens:', event.totalUsage.totalTokens);
 *
 *     // Calculate and log cost
 *     const cost = calculateCost(event.totalUsage, 'gpt-4');
 *     console.log('  Estimated cost: 
 + cost.toFixed(4));
 *
 *     // Count tool usage across all steps
 *     const toolCallCount = event.steps.reduce(
 *       (sum, step) => sum + (step.toolCalls?.length ?? 0),
 *       0
 *     );
 *     console.log('  Total tool calls:', toolCallCount);
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Database storage example
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     // Store complete execution in database
 *     await db.agentRuns.create({
 *       agentId: agent.id,
 *       startTime: event.steps[0]?.timestamp,
 *       endTime: new Date(),
 *       stepCount: event.steps.length,
 *       finalText: event.text,
 *       finishReason: event.finishReason,
 *       promptTokens: event.totalUsage.promptTokens,
 *       completionTokens: event.totalUsage.completionTokens,
 *       totalTokens: event.totalUsage.totalTokens,
 *       cost: calculateCost(event.totalUsage, 'gpt-4'),
 *       toolCalls: event.steps.flatMap(s => s.toolCalls ?? []),
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Analytics and monitoring example
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     // Track in analytics platform
 *     await analytics.track('agent_completed', {
 *       agentId: agent.id,
 *       stepCount: event.steps.length,
 *       totalTokens: event.totalUsage.totalTokens,
 *       finishReason: event.finishReason,
 *       duration: calculateDuration(event.steps),
 *       toolsUsed: getUniqueToolNames(event.steps),
 *     });
 *
 *     // Send alert if execution was expensive
 *     const cost = calculateCost(event.totalUsage, 'gpt-4');
 *     if (cost > 1.0) {
 *       await sendAlert({
 *         type: 'high_cost',
 *         agentId: agent.id,
 *         cost,
 *         tokens: event.totalUsage.totalTokens,
 *       });
 *     }
 *
 *     // Update performance metrics
 *     await metrics.record({
 *       metric: 'agent_execution_time',
 *       value: calculateDuration(event.steps),
 *       tags: { agentId: agent.id },
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Detailed step analysis example
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     console.log('\n=== Execution Analysis ===');
 *
 *     // Analyze each step
 *     event.steps.forEach((step, index) => {
 *       console.log(`\nStep ${index + 1} (${step.stepType}):`);
 *       console.log(`  Tokens: ${step.usage.totalTokens}`);
 *       console.log(`  Tools called: ${step.toolCalls?.length ?? 0}`);
 *       if (step.toolCalls) {
 *         step.toolCalls.forEach(call => {
 *           console.log(`    - ${call.toolName}`);
 *         });
 *       }
 *     });
 *
 *     // Calculate averages
 *     const avgTokensPerStep = event.totalUsage.totalTokens / event.steps.length;
 *     console.log(`\nAverage tokens per step: ${avgTokensPerStep.toFixed(2)}`);
 *
 *     // Find most expensive step
 *     const mostExpensiveStep = event.steps.reduce((max, step) =>
 *       step.usage.totalTokens > max.usage.totalTokens ? step : max
 *     );
 *     console.log(`Most expensive step: ${mostExpensiveStep.usage.totalTokens} tokens`);
 *   },
 * });
 * ```
 *
 * @see {@link ToolLoopAgentSettings.onFinish} for configuration
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step callback
 * @see {@link StepResult} for step result details
 * @see {@link LanguageModelUsage} for usage information
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Array of all step results from the agent execution.
     *
     * @remarks
     * Contains detailed information about each step the agent took,
     * including initial and continuation steps. Each step includes:
     * - Generated text
     * - Tool calls and results
     * - Token usage
     * - Finish reason
     * - Warnings (if any)
     *
     * Useful for:
     * - Analyzing agent behavior
     * - Debugging multi-step reasoning
     * - Calculating per-step metrics
     * - Understanding the agent's decision-making process
     *
     * @example
     * ```typescript
     * onFinish: (event) => {
     *   console.log(`Agent took ${event.steps.length} steps`);
     *   event.steps.forEach((step, i) => {
     *     console.log(`Step ${i + 1}: ${step.stepType}`);
     *     console.log(`  Text: ${step.text}`);
     *     console.log(`  Tokens: ${step.usage.totalTokens}`);
     *   });
     * }
     * ```
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Aggregated token usage across all steps.
     *
     * @remarks
     * This is the sum of token usage from all steps in the agent execution.
     * Includes:
     * - `promptTokens`: Total tokens used in prompts across all steps
     * - `completionTokens`: Total tokens generated across all steps
     * - `totalTokens`: Sum of prompt and completion tokens
     *
     * Use this for:
     * - Cost calculation
     * - Usage monitoring
     * - Performance analysis
     * - Billing and quotas
     *
     * **Note:** This is different from `event.usage`, which only contains
     * the usage for the final step.
     *
     * @example
     * ```typescript
     * onFinish: (event) => {
     *   const cost = (
     *     event.totalUsage.promptTokens * 0.00003 +
     *     event.totalUsage.completionTokens * 0.00006
     *   );
     *   console.log(`Total cost: ${cost.toFixed(4)}`);
     *   console.log(`Total tokens: ${event.totalUsage.totalTokens}`);
     * }
     * ```
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
