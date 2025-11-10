/**
 * @fileoverview Callback type for individual agent step completion.
 *
 * This module defines the callback type that is invoked after each step
 * (LLM call) completes during agent execution.
 *
 * @module tool-loop-agent-on-step-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step completes during agent execution.
 *
 * This callback is set using the `onStepFinish` option in ToolLoopAgentSettings.
 * It is called after every LLM call, including both intermediate steps (that result
 * in tool calls) and the final step (that produces the final response).
 *
 * Use this callback to:
 * - Monitor progress in real-time
 * - Log intermediate results
 * - Update UI with step-by-step progress
 * - Implement custom logic based on tool calls
 * - Track usage per step
 * - Debug agent behavior
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param stepResult - The result of the completed step
 * @param stepResult.text - The generated text from this step
 * @param stepResult.toolCalls - Tool calls made in this step
 * @param stepResult.toolResults - Results from tool executions in this step
 * @param stepResult.finishReason - Why this step finished
 * @param stepResult.usage - Token usage for this step only
 * @param stepResult.warnings - Any warnings generated during this step
 * @param stepResult.stepNumber - The step number (starting from 1)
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
 *   tools: {
 *     getWeather: { /* ... *\/ },
 *     searchWeb: { /* ... *\/ },
 *   },
 *   onStepFinish: (step) => {
 *     console.log(`\n--- Step ${step.stepNumber} ---`);
 *     console.log(`Text: ${step.text}`);
 *     console.log(`Tool calls: ${step.toolCalls.length}`);
 *
 *     // Log each tool call
 *     step.toolCalls.forEach(tc => {
 *       console.log(`  - ${tc.toolName}(${JSON.stringify(tc.args)})`);
 *     });
 *
 *     // Log tool results
 *     step.toolResults.forEach(tr => {
 *       console.log(`  Result: ${JSON.stringify(tr.result)}`);
 *     });
 *
 *     console.log(`Usage: ${step.usage.totalTokens} tokens`);
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Real-time UI updates
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { /* ... *\/ },
 *   onStepFinish: async (step) => {
 *     // Update progress indicator
 *     updateProgressUI({
 *       currentStep: step.stepNumber,
 *       message: step.text,
 *       toolsUsed: step.toolCalls.map(tc => tc.toolName),
 *     });
 *
 *     // Notify user of tool usage
 *     if (step.toolCalls.length > 0) {
 *       notifyUser(`Using tools: ${step.toolCalls.map(tc => tc.toolName).join(', ')}`);
 *     }
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Logging and analytics
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { /* ... *\/ },
 *   onStepFinish: async (step) => {
 *     // Log to analytics service
 *     await analytics.track('agent_step_completed', {
 *       stepNumber: step.stepNumber,
 *       finishReason: step.finishReason,
 *       toolCallCount: step.toolCalls.length,
 *       toolNames: step.toolCalls.map(tc => tc.toolName),
 *       tokenUsage: step.usage,
 *       hasWarnings: step.warnings && step.warnings.length > 0,
 *     });
 *   },
 * });
 * ```
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
