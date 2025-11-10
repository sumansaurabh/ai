/**
 * @fileoverview Callback type for agent completion events.
 *
 * This module defines the callback type that is invoked when a ToolLoopAgent
 * completes all steps and the tool loop terminates.
 *
 * @module tool-loop-agent-on-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when an agent finishes processing.
 *
 * This callback is set using the `onFinish` option in ToolLoopAgentSettings.
 * It is called once after all steps complete, providing access to the final
 * result, all intermediate steps, and aggregated usage information.
 *
 * Use this callback to:
 * - Log final results and metrics
 * - Store conversation history
 * - Update analytics or monitoring systems
 * - Trigger follow-up actions based on the complete result
 * - Calculate costs based on total token usage
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param event - The completion event containing the final result and all steps
 * @param event.text - The final generated text from the last step
 * @param event.toolCalls - Tool calls from the final step
 * @param event.toolResults - Tool results from the final step
 * @param event.steps - Array containing all steps taken during execution
 * @param event.totalUsage - Aggregated token usage across all steps
 * @param event.finishReason - The reason the generation stopped
 * @param event.usage - Usage for the final step only
 *
 * @returns A void promise or void (the callback can be async or sync)
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { /* ... *\/ },
 *   onFinish: async (result) => {
 *     // Log completion metrics
 *     console.log('Agent completed execution');
 *     console.log(`Total steps: ${result.steps.length}`);
 *     console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
 *     console.log(`Completion tokens: ${result.totalUsage.completionTokens}`);
 *     console.log(`Prompt tokens: ${result.totalUsage.promptTokens}`);
 *
 *     // Calculate cost
 *     const costPerToken = 0.00003; // Example: $0.03 per 1K tokens
 *     const totalCost = result.totalUsage.totalTokens * costPerToken;
 *     console.log(`Estimated cost: $${totalCost.toFixed(4)}`);
 *
 *     // Save to database
 *     await database.conversations.create({
 *       steps: result.steps,
 *       finalText: result.text,
 *       usage: result.totalUsage,
 *       finishReason: result.finishReason,
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Analyzing tool usage patterns
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { getWeather, searchWeb, calculateMath },
 *   onFinish: (result) => {
 *     // Collect all tool calls across all steps
 *     const allToolCalls = result.steps.flatMap(step => step.toolCalls);
 *
 *     // Count usage per tool
 *     const toolUsage = allToolCalls.reduce((acc, tc) => {
 *       acc[tc.toolName] = (acc[tc.toolName] || 0) + 1;
 *       return acc;
 *     }, {} as Record<string, number>);
 *
 *     console.log('Tool usage summary:', toolUsage);
 *     // { getWeather: 2, searchWeb: 1, calculateMath: 3 }
 *   },
 * });
 * ```
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Details for all steps taken during agent execution.
     *
     * This includes every LLM call made during the tool loop, from the initial
     * call through all intermediate tool-calling steps to the final step.
     * Each step contains the text, tool calls, tool results, and usage for that step.
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Total usage aggregated across all steps.
     *
     * This is the sum of token usage from all steps, providing the complete
     * cost accounting for the entire agent execution. Includes:
     * - `promptTokens`: Total input tokens across all steps
     * - `completionTokens`: Total output tokens across all steps
     * - `totalTokens`: Sum of prompt and completion tokens
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
