/**
 * @fileoverview
 * Callback type for agent completion events.
 *
 * This module defines the callback type that is invoked when a ToolLoopAgent
 * completes all steps and reaches its final state.
 *
 * @module agent/tool-loop-agent-on-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when an agent completes all steps.
 *
 * This callback is set using the `onFinish` option in {@link ToolLoopAgentSettings}
 * and is called once at the end of agent execution with the complete final state,
 * including all steps taken and aggregated usage metrics.
 *
 * Use this callback to:
 * - Log or save the complete conversation history
 * - Calculate total costs based on token usage
 * - Trigger follow-up actions based on the final result
 * - Collect analytics and metrics
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param event - The final result containing the last step plus aggregated data
 * @param event.steps - Array of all step results from the tool loop
 * @param event.totalUsage - Summed token usage across all steps
 * @param event.text - Final text output from the last step
 * @param event.toolCalls - Tool calls from the final step
 * @param event.toolResults - Tool results from the final step
 * @param event.finishReason - The reason the agent stopped
 *
 * @returns A promise or void. The agent waits for this callback to complete.
 *
 * @example
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   onFinish: async ({ text, steps, totalUsage }) => {
 *     console.log(`Agent completed in ${steps.length} steps`);
 *     console.log(`Total tokens: ${totalUsage.totalTokens}`);
 *     console.log(`Final output: ${text}`);
 *
 *     // Calculate cost
 *     const cost = (totalUsage.promptTokens * 0.00001) +
 *                  (totalUsage.completionTokens * 0.00003);
 *     console.log(`Estimated cost: $${cost.toFixed(4)}`);
 *
 *     // Save to database
 *     await db.conversations.insert({
 *       steps,
 *       usage: totalUsage,
 *       finalText: text,
 *       timestamp: new Date()
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Trigger follow-up action based on result
 * onFinish: async ({ text, steps, finishReason }) => {
 *   if (finishReason === 'stop' && text.includes('ACTION_REQUIRED')) {
 *     await sendNotification({
 *       message: 'Agent requires manual intervention',
 *       details: text
 *     });
 *   }
 *
 *   // Log all tool calls for auditing
 *   const allToolCalls = steps.flatMap(s => s.toolCalls);
 *   await auditLog.recordToolCalls(allToolCalls);
 * }
 * ```
 *
 * @see {@link ToolLoopAgentSettings.onFinish}
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step callbacks
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Array containing the results from all steps in the tool loop.
     *
     * Each element is a {@link StepResult} with details about that step's
     * text output, tool calls, tool results, and token usage.
     *
     * @remarks
     * Steps are ordered chronologically from first to last.
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Aggregated token usage across all steps.
     *
     * This is the sum of token usage from all individual steps, providing
     * a complete view of the agent's resource consumption.
     *
     * @remarks
     * Includes `promptTokens`, `completionTokens`, and `totalTokens`.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
