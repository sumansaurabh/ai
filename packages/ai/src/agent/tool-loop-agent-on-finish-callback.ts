import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when the agent completes all steps.
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param event - The final result containing the last step and aggregated data
 *
 * @returns A promise or void
 *
 * @remarks
 * This callback is triggered once when the agent finishes execution, after all
 * steps are complete. It provides:
 * - All properties from the final step (text, tool calls, finish reason, etc.)
 * - An array of all step results
 * - Aggregated token usage across all steps
 *
 * Use this callback for:
 * - Final logging and analytics
 * - Cost tracking and billing
 * - Storing complete conversation history
 * - Performance monitoring
 * - Cleanup operations
 * - Sending completion notifications
 *
 * @example
 * Basic completion logging:
 * ```typescript
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     console.log(`Agent completed in ${result.steps.length} steps`);
 *     console.log(`Final response: ${result.text}`);
 *     console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
 *     console.log(`Finish reason: ${result.finishReason}`);
 *   }
 * });
 * ```
 *
 * @example
 * Cost tracking and billing:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     // Calculate cost based on token usage
 *     const cost = calculateCost({
 *       promptTokens: result.totalUsage.promptTokens,
 *       completionTokens: result.totalUsage.completionTokens,
 *       model: 'gpt-4'
 *     });
 *
 *     // Record usage for billing
 *     await billing.recordUsage({
 *       userId: currentUser.id,
 *       cost,
 *       tokens: result.totalUsage.totalTokens,
 *       timestamp: new Date()
 *     });
 *
 *     console.log(`Cost: ${cost.toFixed(4)}`);
 *   }
 * });
 * ```
 *
 * @example
 * Storing conversation history:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     // Save complete conversation to database
 *     await db.conversations.create({
 *       userId: currentUser.id,
 *       steps: result.steps.map(step => ({
 *         stepNumber: step.stepNumber,
 *         text: step.text,
 *         toolCalls: step.toolCalls,
 *         toolResults: step.toolResults,
 *         usage: step.usage
 *       })),
 *       finalText: result.text,
 *       totalUsage: result.totalUsage,
 *       completedAt: new Date()
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * Analytics and monitoring:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     // Aggregate tool usage statistics
 *     const toolUsage = result.steps.reduce((acc, step) => {
 *       step.toolCalls.forEach(tc => {
 *         acc[tc.toolName] = (acc[tc.toolName] || 0) + 1;
 *       });
 *       return acc;
 *     }, {} as Record<string, number>);
 *
 *     // Send to analytics
 *     await analytics.track('agent_complete', {
 *       stepCount: result.steps.length,
 *       totalTokens: result.totalUsage.totalTokens,
 *       toolUsage,
 *       finishReason: result.finishReason,
 *       duration: result.steps.reduce((sum, s) => sum + (s.duration || 0), 0)
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * Error handling and notifications:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onFinish: async (result) => {
 *     // Check for errors in any step
 *     const hasErrors = result.steps.some(step =>
 *       step.toolResults?.some(tr => tr.error)
 *     );
 *
 *     if (hasErrors) {
 *       await notifyAdmin({
 *         message: 'Agent completed with errors',
 *         steps: result.steps,
 *         userId: currentUser.id
 *       });
 *     }
 *
 *     // Check if stopped due to max steps
 *     if (result.finishReason === 'stop-condition') {
 *       console.warn('Agent stopped due to stop condition');
 *     }
 *   }
 * });
 * ```
 *
 * @see {@link ToolLoopAgentOnStepFinishCallback} for per-step callbacks
 * @see {@link StepResult} for the step result structure
 * @see {@link LanguageModelUsage} for token usage details
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Details for all steps executed by the agent.
     *
     * @remarks
     * Contains the complete history of the agent's execution, including
     * all LLM calls, tool invocations, and results. Each step includes:
     * - Step number
     * - Generated text
     * - Tool calls and results
     * - Token usage
     * - Finish reason
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Total token usage across all steps.
     *
     * @remarks
     * This is the sum of token usage from all steps, including:
     * - `promptTokens`: Total tokens in all prompts
     * - `completionTokens`: Total tokens in all completions
     * - `totalTokens`: Sum of prompt and completion tokens
     *
     * Use this for cost calculation and usage monitoring.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
