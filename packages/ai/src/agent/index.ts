/**
 * @file index.ts
 * @description Public API exports for the AI SDK agent system.
 *
 * This file serves as the main entry point for the agent module, exporting all
 * public types, classes, and functions needed to work with agents in the AI SDK.
 *
 * The agent system provides:
 * - Core Agent interface and ToolLoopAgent implementation
 * - Configuration types and callbacks
 * - UI integration utilities for streaming responses
 * - Type inference utilities for type-safe agent usage
 *
 * Key Exports:
 *
 * Core Types & Classes:
 * - Agent: Core agent interface
 * - ToolLoopAgent: Default agent implementation with tool loop
 * - ToolLoopAgentSettings: Configuration options for ToolLoopAgent
 *
 * Callbacks:
 * - ToolLoopAgentOnStepFinishCallback: Per-step monitoring
 * - ToolLoopAgentOnFinishCallback: Completion callback
 *
 * UI Integration:
 * - createAgentUIStream: Creates UI message stream from agent
 * - createAgentUIStreamResponse: Returns Response with agent stream
 * - pipeAgentUIStreamToResponse: Pipes to Node.js ServerResponse
 *
 * Type Utilities:
 * - InferAgentUIMessage: Infers UI message type from agent
 *
 * @module agent
 *
 * @example
 * ```typescript
 * // Basic agent usage
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { /* ... *\/ }
 * });
 *
 * const result = await agent.generate({
 *   prompt: 'Hello!'
 * });
 * ```
 *
 * @example
 * ```typescript
 * // UI integration with Next.js
 * import { createAgentUIStreamResponse } from 'ai';
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages
 *   });
 * }
 * ```
 */

// Core agent interface
export { type Agent } from './agent';

// Callback types
export { type ToolLoopAgentOnFinishCallback } from './tool-loop-agent-on-finish-callback';
export { type ToolLoopAgentOnStepFinishCallback } from './tool-loop-agent-on-step-finish-callback';

// Agent configuration
export {
  type ToolLoopAgentSettings,

  /**
   * @deprecated Use `ToolLoopAgentSettings` instead.
   */
  type ToolLoopAgentSettings as Experimental_AgentSettings,
} from './tool-loop-agent-settings';

// Agent implementation
export {
  ToolLoopAgent,

  /**
   * @deprecated Use `ToolLoopAgent` instead.
   */
  ToolLoopAgent as Experimental_Agent,
} from './tool-loop-agent';

// Type inference utilities
export {
  /**
   * @deprecated Use `InferAgentUIMessage` instead.
   */
  type InferAgentUIMessage as Experimental_InferAgentUIMessage,
  type InferAgentUIMessage,
} from './infer-agent-ui-message';

// UI integration functions
export { createAgentUIStreamResponse } from './create-agent-ui-stream-response';
export { createAgentUIStream } from './create-agent-ui-stream';
export { pipeAgentUIStreamToResponse } from './pipe-agent-ui-stream-to-response';
