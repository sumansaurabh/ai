import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function type for monitoring individual agent steps.
 *
 * @typeParam TOOLS - The set of tools available to the agent. Must extend `ToolSet`.
 *
 * @param stepResult - The result of the completed step
 *
 * @returns A promise that resolves when the callback completes, or void for synchronous callbacks
 *
 * @remarks
 * This callback is invoked after each LLM call in the agent's tool loop, including
 * intermediate steps. It provides visibility into the agent's execution process and
 * is useful for:
 *
 * - **Logging and Debugging**: Track what the agent is doing at each step
 * - **Progress Tracking**: Show real-time progress to users
 * - **Analytics**: Collect metrics about agent behavior
 * - **Custom Validation**: Implement custom logic to validate or modify behavior
 * - **Cost Monitoring**: Track token usage per step
 *
 * The callback receives a {@link StepResult} object containing:
 * - `stepType`: Type of step ('initial' or 'continue')
 * - `text`: Generated text in this step
 * - `toolCalls`: Array of tool calls made (if any)
 * - `toolResults`: Array of tool execution results (if any)
 * - `usage`: Token usage information for this step
 * - `finishReason`: Why this step finished ('stop', 'length', 'tool-calls', etc.)
 * - `warnings`: Any warnings generated during this step
 * - `request`: The request that was sent to the LLM
 * - `response`: The raw response from the LLM
 *
 * **Important Notes:**
 * - The callback can be async (return a Promise) or sync (return void)
 * - Errors thrown in the callback will propagate and stop agent execution
 * - The callback is called for every step, so keep it performant
 * - For final aggregated results, use {@link ToolLoopAgentOnFinishCallback} instead
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (step) => {
 *     // Log step information
 *     console.log(`\n--- Step ${step.stepType} ---`);
 *     console.log('Text:', step.text);
 *     console.log('Tool calls:', step.toolCalls?.length ?? 0);
 *     console.log('Tokens used:', step.usage.totalTokens);
 *     console.log('Finish reason:', step.finishReason);
 *
 *     // Log tool details
 *     if (step.toolCalls) {
 *       for (const call of step.toolCalls) {
 *         console.log(`  - Called: ${call.toolName}`);
 *         console.log(`    Args:`, call.args);
 *       }
 *     }
 *
 *     // Track in analytics
 *     await analytics.track('agent_step', {
 *       stepType: step.stepType,
 *       toolCallCount: step.toolCalls?.length ?? 0,
 *       tokenCount: step.usage.totalTokens,
 *       finishReason: step.finishReason,
 *     });
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Progress tracking example
 * let stepCount = 0;
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: (step) => {
 *     stepCount++;
 *     console.log(`Progress: Step ${stepCount} completed`);
 *
 *     // Show tool usage
 *     if (step.toolCalls && step.toolCalls.length > 0) {
 *       console.log(`  Using tools: ${step.toolCalls.map(c => c.toolName).join(', ')}`);
 *     }
 *
 *     // Show partial results
 *     if (step.text) {
 *       console.log(`  Generated: ${step.text.substring(0, 100)}...`);
 *     }
 *   },
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Cost monitoring example
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 *   onStepFinish: async (step) => {
 *     // Calculate cost for this step
 *     const cost = calculateCost(step.usage, 'gpt-4');
 *
 *     // Store in database
 *     await db.stepCosts.create({
 *       agentId: agent.id,
 *       stepType: step.stepType,
 *       promptTokens: step.usage.promptTokens,
 *       completionTokens: step.usage.completionTokens,
 *       totalTokens: step.usage.totalTokens,
 *       cost,
 *       timestamp: new Date(),
 *     });
 *
 *     // Alert if cost is high
 *     if (cost > 0.10) {
 *       console.warn(`⚠️  High cost step: ${cost.toFixed(4)}`);
 *     }
 *   },
 * });
 * ```
 *
 * @see {@link ToolLoopAgentSettings.onStepFinish} for configuration
 * @see {@link ToolLoopAgentOnFinishCallback} for final completion callback
 * @see {@link StepResult} for step result details
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
