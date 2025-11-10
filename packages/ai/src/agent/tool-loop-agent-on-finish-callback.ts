/**
 * @fileoverview Callback type for agent completion events.
 *
 * This module defines the `ToolLoopAgentOnFinishCallback` type, which is used
 * to handle events when an agent completes all its steps. This callback provides
 * access to the final result, all intermediate steps, and cumulative usage statistics.
 *
 * @module agent/tool-loop-agent-on-finish-callback
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step callbacks
 * @see {@link ToolLoopAgentSettings} for configuration
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentOnFinishCallback } from 'ai';
 *
 * const onFinish: ToolLoopAgentOnFinishCallback = async (result) => {
 *   console.log(`Agent completed in ${result.steps.length} steps`);
 *   console.log(`Total tokens used: ${result.totalUsage.totalTokens}`);
 * };
 * ```
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback type invoked when a ToolLoopAgent completes all execution steps.
 *
 * This callback is triggered after the agent finishes its tool loop, providing
 * comprehensive information about the entire execution including:
 * - The final step result (text, tool calls, finish reason, etc.)
 * - All intermediate steps taken during execution
 * - Cumulative token usage across all steps
 *
 * Use this callback to:
 * - Log completion metrics and analytics
 * - Store conversation history
 * - Track token usage for billing
 * - Trigger follow-up actions
 * - Update UI state after completion
 *
 * @template TOOLS - The ToolSet type defining available tools
 *
 * @param {object} event - The completion event object
 * @param {StepResult<TOOLS>[]} event.steps - Array of all step results from the execution
 * @param {LanguageModelUsage} event.totalUsage - Cumulative token usage across all steps
 * @param {string} event.text - Final generated text from the agent
 * @param {Array} event.toolCalls - Tool calls from the final step
 * @param {Array} event.toolResults - Tool results from the final step
 * @param {string} event.finishReason - Reason the agent stopped (e.g., 'stop', 'tool-calls', 'length')
 * @param {number} event.stepNumber - Total number of steps executed
 *
 * @returns {Promise<void> | void} Can be async or sync
 *
 * @example
 * ```typescript
 * // Basic usage - log completion
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onFinish: async (result) => {
 *     console.log('Agent finished!');
 *     console.log(`Steps: ${result.steps.length}`);
 *     console.log(`Tokens: ${result.totalUsage.totalTokens}`);
 *     console.log(`Final text: ${result.text}`);
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Track usage for billing
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onFinish: async (result) => {
 *     await database.trackUsage({
 *       userId: currentUser.id,
 *       promptTokens: result.totalUsage.promptTokens,
 *       completionTokens: result.totalUsage.completionTokens,
 *       totalTokens: result.totalUsage.totalTokens,
 *       stepCount: result.steps.length
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Save conversation history
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onFinish: async (result) => {
 *     // Save all steps for conversation replay
 *     await conversationStore.save({
 *       conversationId: session.id,
 *       steps: result.steps.map(step => ({
 *         stepNumber: step.stepNumber,
 *         text: step.text,
 *         toolCalls: step.toolCalls,
 *         toolResults: step.toolResults,
 *         usage: step.usage
 *       })),
 *       totalUsage: result.totalUsage,
 *       finishReason: result.finishReason,
 *       completedAt: new Date()
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Trigger follow-up actions based on results
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onFinish: async (result) => {
 *     // Check if agent used specific tools
 *     const usedEmailTool = result.steps.some(step =>
 *       step.toolCalls?.some(call => call.toolName === 'sendEmail')
 *     );
 *
 *     if (usedEmailTool) {
 *       await notifyUser('Email was sent by the agent');
 *     }
 *
 *     // Alert on excessive token usage
 *     if (result.totalUsage.totalTokens > 10000) {
 *       await alertAdmin('High token usage detected', {
 *         tokens: result.totalUsage.totalTokens,
 *         steps: result.steps.length
 *       });
 *     }
 *   }
 * });
 * ```
 *
 * @see {@link StepResult} for step result structure
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step monitoring
 * @see {@link ToolLoopAgentSettings} for agent configuration
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
Details for all steps.
   */
    readonly steps: StepResult<TOOLS>[];

    /**
Total usage for all steps. This is the sum of the usage of all steps.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
