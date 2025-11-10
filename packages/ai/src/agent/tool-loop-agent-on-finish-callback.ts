/**
 * @fileoverview
 * Callback type for handling agent completion events.
 *
 * This module defines the callback interface that is invoked when a ToolLoopAgent
 * completes all its steps and finishes execution. It provides access to the final
 * step result, all intermediate steps, and aggregated usage statistics.
 *
 * @module tool-loop-agent-on-finish-callback
 *
 * @example Basic usage
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     console.log(`Completed in ${event.steps.length} steps`);
 *     console.log(`Total tokens: ${event.totalUsage.totalTokens}`);
 *     console.log(`Final text: ${event.text}`);
 *   },
 * });
 * ```
 *
 * @example Logging and analytics
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     await analytics.track('agent_completed', {
 *       stepCount: event.steps.length,
 *       toolCallCount: event.toolCalls.length,
 *       totalTokens: event.totalUsage.totalTokens,
 *       finishReason: event.finishReason,
 *     });
 *   },
 * });
 * ```
 *
 * @example Error handling and cleanup
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onFinish: async (event) => {
 *     try {
 *       await saveConversation({
 *         messages: event.messages,
 *         steps: event.steps,
 *         usage: event.totalUsage,
 *       });
 *     } catch (error) {
 *       console.error('Failed to save conversation:', error);
 *     }
 *   },
 * });
 * ```
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback that is invoked when the agent completes all steps and finishes execution.
 *
 * This callback receives the final step result along with additional information
 * about the entire execution, including all intermediate steps and total resource usage.
 *
 * Use this callback to:
 * - Log completion events
 * - Save final results to a database
 * - Track usage metrics and costs
 * - Trigger downstream workflows
 * - Clean up resources
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param event - The completion event containing:
 *   - All properties from the final StepResult (text, toolCalls, messages, etc.)
 *   - `steps`: Array of all step results from the entire execution
 *   - `totalUsage`: Aggregated token usage across all steps
 *
 * @returns A promise or void (both sync and async callbacks are supported)
 *
 * @example Comprehensive completion handler
 * ```typescript
 * const onFinish: ToolLoopAgentOnFinishCallback = async (event) => {
 *   // Access final result
 *   console.log('Final response:', event.text);
 *   console.log('Finish reason:', event.finishReason);
 *
 *   // Review all steps
 *   for (const step of event.steps) {
 *     console.log(`Step ${step.stepNumber}:`, {
 *       toolCalls: step.toolCalls.length,
 *       tokens: step.usage.totalTokens,
 *     });
 *   }
 *
 *   // Track total usage
 *   console.log('Total usage:', {
 *     prompt: event.totalUsage.promptTokens,
 *     completion: event.totalUsage.completionTokens,
 *     total: event.totalUsage.totalTokens,
 *   });
 *
 *   // Save to database
 *   await db.conversations.create({
 *     messages: event.messages,
 *     stepCount: event.steps.length,
 *     totalTokens: event.totalUsage.totalTokens,
 *   });
 * };
 * ```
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
