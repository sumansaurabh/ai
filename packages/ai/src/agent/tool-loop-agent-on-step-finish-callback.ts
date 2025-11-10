/**
 * @fileoverview
 * Callback type for individual agent step completion events.
 *
 * This module defines the callback type that is invoked after each step
 * in a ToolLoopAgent's execution, allowing for monitoring and custom logic
 * between LLM calls.
 *
 * @module agent/tool-loop-agent-on-step-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step completes in the tool loop.
 *
 * This callback is set using the `onStepFinish` option in {@link ToolLoopAgentSettings}
 * and is called after every LLM invocation in the agent's execution, including
 * intermediate steps where tools are called.
 *
 * Use this callback to:
 * - Monitor agent progress in real-time
 * - Log individual steps for debugging
 * - Implement custom logic between steps (e.g., validation, rate limiting)
 * - Track metrics per step
 * - Abort execution based on step results
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param stepResult - The result of the completed step
 * @param stepResult.text - Text output from this step
 * @param stepResult.toolCalls - Tool calls made in this step
 * @param stepResult.toolResults - Results from executed tools in this step
 * @param stepResult.usage - Token usage for this specific step
 * @param stepResult.stepCount - The step number (1-indexed)
 * @param stepResult.finishReason - Why this step finished
 *
 * @returns A promise or void. The agent waits for this callback before continuing to the next step.
 *
 * @remarks
 * This callback is called for EVERY step, including intermediate steps. For a single
 * callback at the end of all steps, use {@link ToolLoopAgentOnFinishCallback} instead.
 *
 * @example
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   onStepFinish: async (stepResult) => {
 *     console.log(`\n=== Step ${stepResult.stepCount} ===`);
 *     console.log(`Text: ${stepResult.text}`);
 *     console.log(`Tool calls: ${stepResult.toolCalls.length}`);
 *     console.log(`Tokens used: ${stepResult.usage.totalTokens}`);
 *     console.log(`Finish reason: ${stepResult.finishReason}`);
 *
 *     // Log each tool call
 *     for (const toolCall of stepResult.toolCalls) {
 *       console.log(`  - Tool: ${toolCall.toolName}`);
 *       console.log(`    Args: ${JSON.stringify(toolCall.args)}`);
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Implement rate limiting between steps
 * let lastStepTime = 0;
 *
 * onStepFinish: async (step) => {
 *   const now = Date.now();
 *   const timeSinceLastStep = now - lastStepTime;
 *
 *   // Ensure at least 1 second between steps
 *   if (timeSinceLastStep < 1000) {
 *     await new Promise(resolve =>
 *       setTimeout(resolve, 1000 - timeSinceLastStep)
 *     );
 *   }
 *
 *   lastStepTime = Date.now();
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Save each step to database for audit trail
 * onStepFinish: async (step) => {
 *   await db.agentSteps.insert({
 *     stepNumber: step.stepCount,
 *     text: step.text,
 *     toolCalls: step.toolCalls,
 *     toolResults: step.toolResults,
 *     usage: step.usage,
 *     finishReason: step.finishReason,
 *     timestamp: new Date()
 *   });
 * }
 * ```
 *
 * @see {@link ToolLoopAgentSettings.onStepFinish}
 * @see {@link ToolLoopAgentOnFinishCallback} for final completion callback
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
