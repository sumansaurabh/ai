/**
 * @fileoverview Callback type for individual agent step completion.
 *
 * This module defines the `ToolLoopAgentOnStepFinishCallback` type, which is
 * invoked after each step of an agent's execution. This enables monitoring,
 * logging, and intervention during the agent's multi-step reasoning process.
 *
 * @module agent/tool-loop-agent-on-step-finish-callback
 * @see {@link ToolLoopAgentOnFinishCallback} for final completion callback
 * @see {@link ToolLoopAgentSettings} for configuration
 *
 * @example
 * ```typescript
 * import { ToolLoopAgentOnStepFinishCallback } from 'ai';
 *
 * const onStepFinish: ToolLoopAgentOnStepFinishCallback = async (step) => {
 *   console.log(`Step ${step.stepNumber} completed`);
 *   console.log(`Generated: ${step.text}`);
 * };
 * ```
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback type invoked after each step of a ToolLoopAgent's execution.
 *
 * This callback is triggered after every LLM call in the agent's tool loop,
 * providing real-time visibility into the agent's reasoning process. Each
 * step includes:
 * - Generated text from the LLM
 * - Tool calls made (if any)
 * - Tool execution results (if any)
 * - Token usage for the step
 * - Finish reason for the step
 *
 * Use this callback to:
 * - Stream intermediate results to users
 * - Log each step for debugging
 * - Implement custom stop conditions
 * - Monitor token usage in real-time
 * - Track tool execution patterns
 * - Update progress indicators
 *
 * @template TOOLS - The ToolSet type defining available tools
 *
 * @param {StepResult<TOOLS>} stepResult - The result of the completed step
 * @param {number} stepResult.stepNumber - The sequential step number (1-indexed)
 * @param {string} stepResult.text - Text generated in this step
 * @param {Array} stepResult.toolCalls - Tool calls requested by the LLM
 * @param {Array} stepResult.toolResults - Results from tool executions
 * @param {string} stepResult.finishReason - Why this step finished ('stop', 'tool-calls', etc.)
 * @param {object} stepResult.usage - Token usage for this step
 * @param {object} stepResult.warnings - Any warnings from this step
 *
 * @returns {Promise<void> | void} Can be async or sync
 *
 * @example
 * ```typescript
 * // Stream steps to console
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onStepFinish: async (step) => {
 *     console.log(`\n--- Step ${step.stepNumber} ---`);
 *     console.log(`Text: ${step.text}`);
 *     console.log(`Tool calls: ${step.toolCalls?.length || 0}`);
 *     console.log(`Tokens used: ${step.usage.totalTokens}`);
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Stream to client in real-time
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onStepFinish: async (step) => {
 *     // Send step to client via WebSocket or SSE
 *     await clientConnection.send({
 *       type: 'agent-step',
 *       stepNumber: step.stepNumber,
 *       text: step.text,
 *       toolCalls: step.toolCalls,
 *       isComplete: step.finishReason !== 'tool-calls'
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Track token usage and costs
 * let totalCost = 0;
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onStepFinish: async (step) => {
 *     // Calculate cost (example rates)
 *     const cost =
 *       (step.usage.promptTokens * 0.01 / 1000) +
 *       (step.usage.completionTokens * 0.03 / 1000);
 *
 *     totalCost += cost;
 *
 *     console.log(`Step ${step.stepNumber} cost: $${cost.toFixed(4)}`);
 *     console.log(`Running total: $${totalCost.toFixed(4)}`);
 *
 *     // Alert if cost exceeds threshold
 *     if (totalCost > 1.00) {
 *       throw new Error('Cost limit exceeded');
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Log tool execution for monitoring
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onStepFinish: async (step) => {
 *     if (step.toolCalls && step.toolCalls.length > 0) {
 *       for (const call of step.toolCalls) {
 *         await logger.info('Tool executed', {
 *           stepNumber: step.stepNumber,
 *           toolName: call.toolName,
 *           args: call.args,
 *           result: step.toolResults?.find(r => r.toolCallId === call.toolCallId)
 *         });
 *       }
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Implement custom validation
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... */ },
 *   onStepFinish: async (step) => {
 *     // Check for problematic content
 *     if (step.text.includes('UNSAFE_CONTENT')) {
 *       throw new Error('Unsafe content detected, stopping agent');
 *     }
 *
 *     // Validate tool usage patterns
 *     const emailCalls = step.toolCalls?.filter(
 *       call => call.toolName === 'sendEmail'
 *     );
 *
 *     if (emailCalls && emailCalls.length > 5) {
 *       throw new Error('Too many email sends in one step');
 *     }
 *   }
 * });
 * ```
 *
 * @see {@link StepResult} for step result structure
 * @see {@link ToolLoopAgentOnFinishCallback} for final completion callback
 * @see {@link ToolLoopAgentSettings} for agent configuration
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
