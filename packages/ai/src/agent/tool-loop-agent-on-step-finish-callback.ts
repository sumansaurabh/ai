/**
 * @file tool-loop-agent-on-step-finish-callback.ts
 * @description Callback type for monitoring individual step completion in ToolLoopAgent.
 *
 * This file defines the callback signature for the onStepFinish hook, which is invoked
 * after each step (LLM call) completes in the agent's tool loop. This enables real-time
 * monitoring, logging, and decision-making based on intermediate step results.
 *
 * Use cases:
 * - Logging step-by-step progress
 * - Collecting metrics on tool usage
 * - Implementing custom approval workflows
 * - Debugging agent behavior
 * - Building observability systems
 *
 * @module tool-loop-agent-on-step-finish-callback
 */

import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step completes in the agent's tool loop.
 *
 * This callback is called synchronously after every LLM invocation, whether or not
 * tools were called in that step. It provides access to the complete step result,
 * including the generated text, tool calls, tool results, and token usage.
 *
 * The callback can be synchronous or asynchronous. If it returns a Promise, the
 * agent will wait for it to resolve before continuing to the next step.
 *
 * Key Use Cases:
 * - Progress tracking: Display step-by-step output to users
 * - Logging: Record all steps for debugging or auditing
 * - Metrics: Track token usage, tool calls, and timing per step
 * - Conditional logic: Make decisions based on intermediate results
 * - Approval workflows: Pause and ask for user approval before tool execution
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param stepResult - Complete result of the step that just finished, including:
 *   - text: The generated text for this step
 *   - toolCalls: Any tool calls made by the model
 *   - toolResults: Results from executed tools
 *   - finishReason: Why this step ended ('stop', 'tool-calls', 'length', etc.)
 *   - usage: Token usage statistics for this step
 *   - stepNumber: The sequential step number (1-indexed)
 *
 * @returns A Promise or void. If a Promise, the agent waits for resolution before continuing.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   onStepFinish: (step) => {
 *     console.log(`Step ${step.stepNumber}: ${step.text}`);
 *     console.log(`Tokens used: ${step.usage.totalTokens}`);
 *
 *     if (step.toolCalls) {
 *       console.log(`Tools called:`, step.toolCalls.map(t => t.toolName));
 *     }
 *
 *     console.log(`Finish reason: ${step.finishReason}`);
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Async callback for logging to external service
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool },
 *   onStepFinish: async (step) => {
 *     await logToDatabase({
 *       stepNumber: step.stepNumber,
 *       text: step.text,
 *       toolCalls: step.toolCalls?.length ?? 0,
 *       tokensUsed: step.usage.totalTokens,
 *       timestamp: new Date()
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Conditional logging based on step content
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { search: searchTool, calculate: calcTool },
 *   onStepFinish: (step) => {
 *     // Only log steps with tool calls
 *     if (step.toolCalls && step.toolCalls.length > 0) {
 *       console.log('Tool usage detected:', {
 *         step: step.stepNumber,
 *         tools: step.toolCalls.map(t => t.toolName),
 *         results: step.toolResults
 *       });
 *     }
 *   }
 * });
 * ```
 *
 * @see {@link ToolLoopAgentOnFinishCallback} for the completion callback
 * @see {@link StepResult} for the complete step result structure
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
