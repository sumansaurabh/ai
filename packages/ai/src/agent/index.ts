/**
 * AI SDK Agent Module
 * 
 * This module provides a powerful agent system for building AI applications
 * that can use tools, maintain conversation state, and execute complex workflows.
 * 
 * @example Quick Start
 * ```typescript
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 * 
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant.',
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a city',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => {
 *         return { temperature: 72, condition: 'sunny' };
 *       }
 *     }
 *   }
 * });
 * 
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 * ```
 * 
 * @see {@link ./QUICKSTART.md} for a quick start guide
 * @see {@link ./README.md} for complete documentation
 * @see {@link ./EXAMPLES.md} for real-world examples
 * @see {@link ./ARCHITECTURE.md} for system architecture
 * @see {@link ./API.md} for full API reference
 * 
 * @module agent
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
