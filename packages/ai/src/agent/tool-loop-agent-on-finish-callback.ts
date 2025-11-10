/**
 * Tool Loop Agent On Finish Callback Module
 *
 * This module defines the callback type that is invoked when an agent
 * completes all steps of execution.
 *
 * @module tool-loop-agent-on-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when an agent finishes all steps.
 *
 * This callback is called once at the end of the entire agent execution
 * with comprehensive information about the final result and all intermediate steps.
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param event - The final result with complete execution information
 * @param event.text - The final generated text
 * @param event.finishReason - Why the agent stopped ('stop', 'length', 'tool-calls', etc.)
 * @param event.usage - Token usage for the final step
 * @param event.steps - Array of all steps executed during the agent run
 * @param event.totalUsage - Cumulative token usage across all steps
 * @param event.toolCalls - All tool calls made during execution
 * @param event.toolResults - All tool results from execution
 *
 * @returns A promise that resolves when the callback completes, or void for synchronous callbacks
 *
 * @remarks
 * Use this callback for:
 * - Logging complete agent executions
 * - Tracking total token usage and costs
 * - Storing conversation history
 * - Sending analytics events
 * - Post-processing the final output
 * - Triggering follow-up actions
 *
 * The callback can be async and will be awaited before the agent call completes.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     // Log execution summary
 *     console.log('Agent execution completed');
 *     console.log(`Total steps: ${result.steps.length}`);
 *     console.log(`Final text: ${result.text}`);
 *     console.log(`Finish reason: ${result.finishReason}`);
 *
 *     // Track usage
 *     console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
 *     console.log(`Total cost: $${calculateCost(result.totalUsage)}`);
 *
 *     // Save to database
 *     await db.conversations.create({
 *       text: result.text,
 *       steps: result.steps.length,
 *       tokenUsage: result.totalUsage,
 *       toolCalls: result.toolCalls,
 *       timestamp: new Date(),
 *     });
 *
 *     // Send analytics
 *     await analytics.track('agent_execution_complete', {
 *       steps: result.steps.length,
 *       tokens: result.totalUsage.totalTokens,
 *       finishReason: result.finishReason,
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Access individual step information
 * onFinish: (result) => {
 *   console.log('Step-by-step breakdown:');
 *
 *   result.steps.forEach((step, index) => {
 *     console.log(`\nStep ${index + 1}:`);
 *     console.log(`  Text: ${step.text}`);
 *     console.log(`  Tool calls: ${step.toolCalls.length}`);
 *     console.log(`  Tokens: ${step.usage.totalTokens}`);
 *   });
 *
 *   // Calculate average tokens per step
 *   const avgTokens = result.totalUsage.totalTokens / result.steps.length;
 *   console.log(`\nAverage tokens per step: ${avgTokens.toFixed(2)}`);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Error handling and monitoring
 * onFinish: async (result) => {
 *   // Check if agent hit limits
 *   if (result.finishReason === 'length') {
 *     await monitoring.alert('Agent hit token limit', {
 *       steps: result.steps.length,
 *       tokens: result.totalUsage.totalTokens,
 *     });
 *   }
 *
 *   // Check for tool errors
 *   const toolErrors = result.toolResults.filter(r => r.error);
 *   if (toolErrors.length > 0) {
 *     await monitoring.alert('Tool execution errors', {
 *       errors: toolErrors,
 *     });
 *   }
 * }
 * ```
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Details for all steps executed during the agent run.
     *
     * @remarks
     * Each step includes:
     * - The step number
     * - Generated text for that step
     * - Tool calls made in that step
     * - Tool results from that step
     * - Token usage for that step
     * - Finish reason for that step
     *
     * Use this to analyze the agent's decision-making process and
     * understand how it arrived at the final result.
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Cumulative token usage across all steps.
     *
     * @remarks
     * This is the sum of token usage from all steps, including:
     * - promptTokens: Total tokens in all prompts
     * - completionTokens: Total tokens in all completions
     * - totalTokens: Total tokens used (prompt + completion)
     *
     * Use this for cost tracking and monitoring token consumption.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
