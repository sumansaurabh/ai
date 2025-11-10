/**
 * @fileoverview
 * Agent module public API exports.
 *
 * This module serves as the main entry point for the agent system, exporting all
 * public types, classes, and functions for building autonomous AI agents with
 * tool-calling capabilities.
 *
 * @module agent
 *
 * ## Overview
 *
 * The agent system provides:
 * - **ToolLoopAgent**: A production-ready agent implementation that iteratively
 *   calls tools until a task is complete
 * - **Agent Interface**: A flexible interface for building custom agents
 * - **Streaming Support**: Built-in streaming for real-time UI updates
 * - **Type Safety**: Full TypeScript support with type inference
 * - **Callbacks**: Hooks for monitoring and customizing agent behavior
 *
 * ## Quick Start
 *
 * ```typescript
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({
 *         location: z.string().describe('The city name'),
 *       }),
 *       execute: async ({ location }) => {
 *         return `Weather in ${location}: Sunny, 72°F`;
 *       },
 *     },
 *   },
 * });
 *
 * // Generate a response
 * const result = await agent.generate({
 *   prompt: 'What is the weather in San Francisco?'
 * });
 *
 * console.log(result.text);
 * ```
 *
 * ## Main Exports
 *
 * ### Core Types
 * - `Agent` - The base agent interface
 * - `ToolLoopAgent` - The main agent implementation
 * - `ToolLoopAgentSettings` - Configuration options for agents
 *
 * ### Callbacks
 * - `ToolLoopAgentOnStepFinishCallback` - Called after each LLM step
 * - `ToolLoopAgentOnFinishCallback` - Called when agent completes
 *
 * ### Streaming Functions
 * - `createAgentUIStream` - Create a UI message stream
 * - `createAgentUIStreamResponse` - Create an HTTP response with streaming
 * - `pipeAgentUIStreamToResponse` - Pipe stream to Node.js response
 *
 * ### Type Utilities
 * - `InferAgentUIMessage` - Extract UI message type from agent
 * - `InferAgentTools` - Extract tools type from agent
 *
 * @example Building a research agent
 * ```typescript
 * import { ToolLoopAgent, stepCountIs } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const researchAgent = new ToolLoopAgent({
 *   id: 'research-agent-v1',
 *   model: openai('gpt-4'),
 *   instructions: 'You are a research assistant. Be thorough and cite sources.',
 *   tools: {
 *     search: searchTool,
 *     readUrl: readUrlTool,
 *     saveNote: saveNoteTool,
 *   },
 *   stopWhen: stepCountIs(15),
 *   onStepFinish: async (step) => {
 *     console.log(`Step ${step.stepNumber}: ${step.toolCalls.length} tools called`);
 *   },
 * });
 * ```
 *
 * @example API route with streaming
 * ```typescript
 * // app/api/agent/route.ts
 * import { createAgentUIStreamResponse } from 'ai';
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *   });
 * }
 * ```
 *
 * @see {@link https://sdk.vercel.ai/docs/ai-sdk-core/agents|Agent Documentation}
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
