/**
 * @file tool-loop-agent-on-finish-callback.ts
 * @description Callback type for agent completion in ToolLoopAgent.
 *
 * This file defines the callback signature for the onFinish hook, which is invoked
 * when the agent completes all steps and the tool loop terminates. This provides
 * access to the final result along with aggregated data from all steps.
 *
 * Use cases:
 * - Logging final results and total token usage
 * - Calculating performance metrics
 * - Storing conversation history
 * - Triggering downstream workflows
 * - Sending completion notifications
 *
 * @module tool-loop-agent-on-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when the agent completes all steps.
 *
 * This callback is called once when the agent's tool loop terminates, providing
 * access to the final step result plus aggregated data from all steps. It includes
 * both the last step's data and summary information like total token usage and
 * the complete step history.
 *
 * The callback can be synchronous or asynchronous. If it returns a Promise, the
 * system will wait for it to resolve before returning the final result to the caller.
 *
 * Termination Conditions:
 * The agent loop can finish due to:
 * - Model returns finish reason other than 'tool-calls'
 * - A tool without an execute function is called
 * - A tool requires approval
 * - Stop condition is met (default: 20 steps)
 *
 * Key Use Cases:
 * - Final logging: Record complete conversation and outcomes
 * - Metrics: Calculate total tokens, cost, duration, tool usage
 * - Persistence: Save final results to database
 * - Analytics: Track success rates, patterns, performance
 * - Notifications: Alert users or systems of completion
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param event - The completion event containing:
 *   - All fields from the final StepResult (text, toolCalls, finishReason, etc.)
 *   - steps: Array of all step results from the entire agent execution
 *   - totalUsage: Aggregated token usage across all steps
 *
 * @returns A Promise or void. If a Promise, the system waits for resolution.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   onFinish: (result) => {
 *     console.log('Agent completed!');
 *     console.log(`Final answer: ${result.text}`);
 *     console.log(`Total steps: ${result.steps.length}`);
 *     console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
 *     console.log(`Finish reason: ${result.finishReason}`);
 *
 *     // Calculate tool usage statistics
 *     const toolUsage = result.steps.reduce((acc, step) => {
 *       step.toolCalls?.forEach(call => {
 *         acc[call.toolName] = (acc[call.toolName] || 0) + 1;
 *       });
 *       return acc;
 *     }, {} as Record<string, number>);
 *
 *     console.log('Tool usage:', toolUsage);
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Async callback for persisting results
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   onFinish: async (result) => {
 *     // Save to database
 *     await db.conversations.create({
 *       finalAnswer: result.text,
 *       steps: result.steps,
 *       totalTokens: result.totalUsage.totalTokens,
 *       completedAt: new Date(),
 *       success: result.finishReason === 'stop'
 *     });
 *
 *     // Send analytics
 *     await analytics.track('agent_completed', {
 *       stepCount: result.steps.length,
 *       tokenCount: result.totalUsage.totalTokens,
 *       duration: calculateDuration(result.steps)
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Calculate costs and performance metrics
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   onFinish: (result) => {
 *     const cost = calculateCost(result.totalUsage);
 *     const avgTokensPerStep = result.totalUsage.totalTokens / result.steps.length;
 *     const successfulToolCalls = result.steps.reduce((sum, step) =>
 *       sum + (step.toolResults?.length ?? 0), 0
 *     );
 *
 *     console.log('Performance Summary:', {
 *       cost,
 *       avgTokensPerStep,
 *       successfulToolCalls,
 *       efficiency: successfulToolCalls / result.steps.length
 *     });
 *   }
 * });
 * ```
 *
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step monitoring
 * @see {@link StepResult} for the step result structure
 * @see {@link LanguageModelUsage} for token usage details
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Array containing the results of all steps executed by the agent.
     * Each entry represents one LLM call in the tool loop.
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Aggregated token usage across all steps.
     * This is the sum of promptTokens, completionTokens, and totalTokens
     * from all individual steps.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
