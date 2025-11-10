import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step in the agent's execution loop.
 *
 * @template TOOLS - The set of tools available to the agent
 *
 * @param stepResult - The result of the completed step
 *
 * @returns A promise or void
 *
 * @remarks
 * This callback is triggered after every LLM call in the agent loop, including
 * intermediate steps. It provides access to:
 * - The step number
 * - Generated text
 * - Tool calls made in this step
 * - Tool results from this step
 * - Token usage for this step
 * - Finish reason
 *
 * Use this callback for:
 * - Real-time logging and monitoring
 * - Progress tracking
 * - Debugging agent behavior
 * - Collecting metrics per step
 * - Implementing custom logic between steps
 *
 * @example
 * Basic logging:
 * ```typescript
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber} completed`);
 *     console.log(`Text: ${step.text}`);
 *     console.log(`Tool calls: ${step.toolCalls.length}`);
 *     console.log(`Tokens used: ${step.usage.totalTokens}`);
 *   }
 * });
 * ```
 *
 * @example
 * Monitoring and analytics:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: async (step) => {
 *     // Send metrics to monitoring service
 *     await analytics.track('agent_step_complete', {
 *       stepNumber: step.stepNumber,
 *       finishReason: step.finishReason,
 *       tokenCount: step.usage.totalTokens,
 *       toolCallCount: step.toolCalls.length,
 *       duration: step.duration
 *     });
 *
 *     // Log tool usage
 *     for (const toolCall of step.toolCalls) {
 *       console.log(`Tool called: ${toolCall.toolName}`);
 *       console.log(`Arguments:`, toolCall.args);
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * Progress updates in UI:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: async (step) => {
 *     // Update progress bar or status
 *     updateProgress({
 *       current: step.stepNumber,
 *       status: `Processing step ${step.stepNumber}...`,
 *       toolsUsed: step.toolCalls.map(tc => tc.toolName)
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * Conditional logic based on step results:
 * ```typescript
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... },
 *   onStepFinish: async (step) => {
 *     // Check for specific conditions
 *     if (step.toolCalls.some(tc => tc.toolName === 'dangerousTool')) {
 *       await notifyAdmin('Dangerous tool was called');
 *     }
 *
 *     // Log errors in tool results
 *     for (const result of step.toolResults) {
 *       if (result.error) {
 *         console.error(`Tool ${result.toolName} failed:`, result.error);
 *       }
 *     }
 *   }
 * });
 * ```
 *
 * @see {@link ToolLoopAgentOnFinishCallback} for the final completion callback
 * @see {@link StepResult} for the step result structure
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
