import { StepResult } from '../generate-text/step-result';
import { ToolSet } from '../generate-text/tool-set';

/**
 * Callback function invoked after each step in a tool loop agent's execution.
 *
 * This callback is triggered whenever a single step (a model generation plus
 * any tool calls) completes during agent execution. It's useful for monitoring
 * progress, logging intermediate results, or implementing custom logic between
 * agent steps.
 *
 * The callback can be synchronous or asynchronous, allowing for both immediate
 * actions and async operations like database logging or API calls.
 *
 * @param stepResult - The result of the completed step, including text, tool calls,
 *                     tool results, and usage information
 * @returns A Promise that resolves when the callback is complete, or void for
 *          synchronous callbacks
 *
 * @example
 * const agent = new ToolLoopAgent({
 *   tools: { weatherTool },
 *   onStepFinish: async (stepResult) => {
 *     console.log('Step completed:', stepResult.text);
 *     console.log('Tool calls:', stepResult.toolCalls);
 *     await logToDatabase(stepResult);
 *   }
 * });
 */
export type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>,
) => Promise<void> | void;
