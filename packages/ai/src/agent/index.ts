/**
 * @fileoverview
 * AI SDK Agent Framework - Public API exports.
 *
 * This module serves as the entry point for the AI SDK Agent framework, exporting
 * all public types, classes, and functions needed to build and deploy AI agents.
 *
 * ## Key Exports
 *
 * ### Core Agent Types
 * - {@link Agent} - The core agent interface
 * - {@link ToolLoopAgent} - Built-in agent implementation with tool loops
 * - {@link ToolLoopAgentSettings} - Configuration for ToolLoopAgent
 *
 * ### Agent Execution
 * - {@link createAgentUIStream} - Create a UI message stream from agent
 * - {@link createAgentUIStreamResponse} - Create HTTP Response with agent stream
 * - {@link pipeAgentUIStreamToResponse} - Pipe agent stream to Node.js ServerResponse
 *
 * ### Callbacks
 * - {@link ToolLoopAgentOnStepFinishCallback} - Callback after each step
 * - {@link ToolLoopAgentOnFinishCallback} - Callback when all steps complete
 *
 * ### Type Utilities
 * - {@link InferAgentUIMessage} - Infer UI message type from agent
 *
 * @module agent
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Create an agent
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   instructions: 'You are a helpful assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get current weather',
 *       parameters: z.object({
 *         location: z.string()
 *       }),
 *       execute: async ({ location }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       }
 *     }
 *   }
 * });
 *
 * // Use the agent
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 * ```
 */

export { type Agent } from './agent';
export { type ToolLoopAgentOnFinishCallback } from './tool-loop-agent-on-finish-callback';
export { type ToolLoopAgentOnStepFinishCallback } from './tool-loop-agent-on-step-finish-callback';
export {
  type ToolLoopAgentSettings,

  /**
   * @deprecated Use `ToolLoopAgentSettings` instead.
   */
  type ToolLoopAgentSettings as Experimental_AgentSettings,
} from './tool-loop-agent-settings';
export {
  ToolLoopAgent,

  /**
   * @deprecated Use `ToolLoopAgent` instead.
   */
  ToolLoopAgent as Experimental_Agent,
} from './tool-loop-agent';
export {
  /**
   * @deprecated Use `InferAgentUIMessage` instead.
   */
  type InferAgentUIMessage as Experimental_InferAgentUIMessage,
  type InferAgentUIMessage,
} from './infer-agent-ui-message';
export { createAgentUIStreamResponse } from './create-agent-ui-stream-response';
export { createAgentUIStream } from './create-agent-ui-stream';
export { pipeAgentUIStreamToResponse } from './pipe-agent-ui-stream-to-response';
