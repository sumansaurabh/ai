import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';
import { LanguageModelUsage } from '../types/usage';

/**
 * Callback function invoked when a tool loop agent completes its entire execution.
 *
 * This callback is triggered when the agent finishes all steps and reaches a
 * final state (either naturally or due to max steps limit). It provides access
 * to the final result, all intermediate steps, and aggregated usage statistics.
 *
 * Use this callback for final cleanup, result processing, cost tracking, or
 * summarizing the entire agent execution.
 *
 * @param event - The completion event containing:
 *                - All properties from the final step result (text, tool calls, etc.)
 *                - steps: Array of all step results from the execution
 *                - totalUsage: Aggregated token usage across all steps
 * @returns A Promise that resolves when the callback is complete, or void for
 *          synchronous callbacks
 *
 * @example
 * const agent = new ToolLoopAgent({
 *   tools: { searchTool, calculatorTool },
 *   onFinish: async (event) => {
 *     console.log('Final answer:', event.text);
 *     console.log('Total steps:', event.steps.length);
 *     console.log('Total tokens used:', event.totalUsage.totalTokens);
 *     await saveResults(event);
 *   }
 * });
 */
export type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    /**
     * Details for all steps in the agent execution.
     */
    readonly steps: StepResult<TOOLS>[];

    /**
     * Total usage for all steps. This is the sum of the usage of all steps.
     */
    readonly totalUsage: LanguageModelUsage;
  },
) => PromiseLike<void> | void;
