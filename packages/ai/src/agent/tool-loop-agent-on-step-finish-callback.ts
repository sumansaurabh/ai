/**
 * Tool Loop Agent On Step Finish Callback Module
 *
 * This module defines the callback type that is invoked after each step
 * of an agent's execution completes.
 *
 * @module tool-loop-agent-on-step-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step of agent execution.
 *
 * This callback is called after every step (LLM invocation) in the tool loop,
 * including intermediate steps. Use it for real-time monitoring, logging,
 * or implementing custom step-based logic.
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param stepResult - The result of the completed step
 * @param stepResult.text - The generated text for this step
 * @param stepResult.toolCalls - Tool calls made in this step
 * @param stepResult.toolResults - Tool results from this step
 * @param stepResult.finishReason - Why this step finished
 * @param stepResult.usage - Token usage for this step
 * @param stepResult.stepNumber - The step number (0-indexed)
 *
 * @returns A promise that resolves when the callback completes, or void for synchronous callbacks
 *
 * @remarks
 * Use this callback for:
 * - Real-time logging of each step
 * - Progress tracking and UI updates
 * - Step-by-step debugging
 * - Early termination based on step results
 * - Token usage monitoring per step
 * - Tool execution tracking
 *
 * The callback can be async and will be awaited before continuing to the next step.
 * This means you can use it to implement rate limiting, delays, or other async operations.
 *
 * Note: This callback fires for EVERY step, so be mindful of performance implications.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: async (step) => {
 *     // Log each step
 *     console.log(`Step ${step.stepNumber + 1} completed`);
 *     console.log(`Text: ${step.text}`);
 *     console.log(`Tool calls: ${step.toolCalls.length}`);
 *     console.log(`Tokens used: ${step.usage.totalTokens}`);
 *
 *     // Track progress
 *     await progressTracker.update({
 *       step: step.stepNumber + 1,
 *       text: step.text,
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Monitor tool execution
 * onStepFinish: async (step) => {
 *   if (step.toolCalls.length > 0) {
 *     console.log('Tools called in this step:');
 *     step.toolCalls.forEach(call => {
 *       console.log(`  - ${call.toolName}: ${JSON.stringify(call.args)}`);
 *     });
 *   }
 *
 *   if (step.toolResults.length > 0) {
 *     console.log('Tool results:');
 *     step.toolResults.forEach((result, i) => {
 *       console.log(`  - ${step.toolCalls[i].toolName}: ${result.result}`);
 *     });
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Implement rate limiting between steps
 * onStepFinish: async (step) => {
 *   // Add delay between steps to avoid rate limits
 *   await new Promise(resolve => setTimeout(resolve, 1000));
 *
 *   console.log(`Step ${step.stepNumber + 1} completed, waiting 1s...`);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Real-time UI updates
 * onStepFinish: (step) => {
 *   // Update UI with step progress
 *   updateUI({
 *     stepNumber: step.stepNumber + 1,
 *     message: step.text,
 *     toolsCalled: step.toolCalls.map(t => t.toolName),
 *     tokensUsed: step.usage.totalTokens,
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Cost tracking per step
 * let totalCost = 0;
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: (step) => {
 *     const stepCost = calculateCost(step.usage, 'gpt-4');
 *     totalCost += stepCost;
 *
 *     console.log(`Step ${step.stepNumber + 1} cost: $${stepCost.toFixed(4)}`);
 *     console.log(`Total cost so far: $${totalCost.toFixed(4)}`);
 *   },
 * });
 * ```
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
