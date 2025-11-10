/**
 * @fileoverview
 * Callback type for handling individual agent step completion events.
 *
 * This module defines the callback interface that is invoked after each step
 * (LLM call) during ToolLoopAgent execution. It provides real-time visibility
 * into the agent's progress and intermediate results.
 *
 * @module tool-loop-agent-on-step-finish-callback
 *
 * @example Basic step logging
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (stepResult) => {
 *     console.log(`Step ${stepResult.stepNumber} completed`);
 *     console.log(`Tool calls: ${stepResult.toolCalls.length}`);
 *     console.log(`Tokens used: ${stepResult.usage.totalTokens}`);
 *   },
 * });
 * ```
 *
 * @example Real-time progress updates
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (stepResult) => {
 *     await updateUI({
 *       step: stepResult.stepNumber,
 *       status: stepResult.finishReason === 'tool-calls' ? 'processing' : 'complete',
 *       text: stepResult.text,
 *     });
 *   },
 * });
 * ```
 *
 * @example Conditional behavior based on tool calls
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (stepResult) => {
 *     // Log only steps with tool calls
 *     if (stepResult.toolCalls.length > 0) {
 *       console.log('Tools called:', stepResult.toolCalls.map(tc => tc.toolName));
 *     }
 *
 *     // Check for specific tool usage
 *     const usedDatabase = stepResult.toolCalls.some(
 *       tc => tc.toolName === 'database'
 *     );
 *     if (usedDatabase) {
 *       await notifyAdmin('Agent accessed database');
 *     }
 *   },
 * });
 * ```
 *
 * @example Usage tracking and rate limiting
 * ```typescript
 * let totalTokens = 0;
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (stepResult) => {
 *     totalTokens += stepResult.usage.totalTokens;
 *
 *     if (totalTokens > 10000) {
 *       console.warn('Token limit approaching:', totalTokens);
 *     }
 *
 *     // Log per-step costs (example with GPT-4 pricing)
 *     const cost = (stepResult.usage.totalTokens / 1000) * 0.03;
 *     console.log(`Step cost: $${cost.toFixed(4)}`);
 *   },
 * });
 * ```
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback that is invoked after each step (LLM call) during agent execution.
 *
 * This callback is called for every step in the tool loop, including intermediate
 * steps where tools are called. It provides real-time visibility into the agent's
 * decision-making process and allows for monitoring, logging, or dynamic behavior
 * adjustments.
 *
 * Use this callback to:
 * - Monitor agent progress in real-time
 * - Log intermediate results and tool calls
 * - Update UI with step-by-step progress
 * - Track token usage per step
 * - Implement custom rate limiting or cost tracking
 * - Debug agent behavior
 *
 * @typeParam TOOLS - The set of tools available to the agent
 *
 * @param stepResult - The result of the completed step, including:
 *   - `stepNumber`: The sequential step number (1-indexed)
 *   - `text`: The text generated in this step
 *   - `toolCalls`: Array of tool calls made in this step
 *   - `toolResults`: Results from executed tools
 *   - `messages`: The conversation history up to this step
 *   - `usage`: Token usage for this specific step
 *   - `finishReason`: Why this step ended ('tool-calls', 'stop', etc.)
 *
 * @returns A promise or void (both sync and async callbacks are supported)
 *
 * @example Comprehensive step handler
 * ```typescript
 * const onStepFinish: ToolLoopAgentOnStepFinishCallback = async (stepResult) => {
 *   // Log step information
 *   console.log(`=== Step ${stepResult.stepNumber} ===`);
 *   console.log('Generated text:', stepResult.text);
 *   console.log('Finish reason:', stepResult.finishReason);
 *
 *   // Log tool calls
 *   if (stepResult.toolCalls.length > 0) {
 *     console.log('Tool calls made:');
 *     for (const call of stepResult.toolCalls) {
 *       console.log(`  - ${call.toolName}:`, call.args);
 *     }
 *   }
 *
 *   // Log tool results
 *   if (stepResult.toolResults.length > 0) {
 *     console.log('Tool results:');
 *     for (const result of stepResult.toolResults) {
 *       console.log(`  - ${result.toolName}:`, result.result);
 *     }
 *   }
 *
 *   // Track usage
 *   console.log('Tokens used:', {
 *     prompt: stepResult.usage.promptTokens,
 *     completion: stepResult.usage.completionTokens,
 *     total: stepResult.usage.totalTokens,
 *   });
 * };
 * ```
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
