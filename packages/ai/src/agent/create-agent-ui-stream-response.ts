/**
 * @fileoverview
 * Creates an HTTP Response with an agent UI message stream.
 *
 * This module provides the `createAgentUIStreamResponse` function, which runs
 * an agent and returns a Response object ready to be sent to the client. This is
 * the easiest way to integrate agent streaming into API routes.
 *
 * @module create-agent-ui-stream-response
 *
 * @example Next.js API route
 * ```typescript
 * // app/api/agent/route.ts
 * import { createAgentUIStreamResponse } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool },
 * });
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
 *   });
 * }
 * ```
 *
 * @example With custom headers and status
 * ```typescript
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Cache-Control': 'no-cache',
 *     },
 *     status: 200,
 *     statusText: 'OK',
 *   });
 * }
 * ```
 *
 * @example With SSE consumption
 * ```typescript
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     consumeSseStream: true, // Enable Server-Sent Events format
 *     onChunk: async (chunk) => {
 *       console.log('Streaming chunk:', chunk.type);
 *     },
 *   });
 * }
 * ```
 */

import { UIMessageStreamOptions } from '../generate-text';
import { Output } from '../generate-text/output';
import { ToolSet } from '../generate-text/tool-set';
import { createUIMessageStreamResponse } from '../ui-message-stream';
import { UIMessageStreamResponseInit } from '../ui-message-stream/ui-message-stream-response-init';
import { InferUITools, UIMessage } from '../ui/ui-messages';
import { Agent } from './agent';
import { createAgentUIStream } from './create-agent-ui-stream';

/**
 * Runs an agent and returns an HTTP Response object with a UI message stream.
 *
 * This is a convenience function that combines `createAgentUIStream` with
 * response creation, making it easy to return streaming agent responses from
 * API routes and serverless functions.
 *
 * The returned Response object:
 * - Has appropriate headers for streaming
 * - Contains the agent's output as a stream
 * - Can be returned directly from API routes
 * - Supports Server-Sent Events format
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history)
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional custom HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to use Server-Sent Events format
 * @param params.onChunk - Optional callback invoked for each streamed chunk
 * @param params.onFinish - Optional callback invoked when streaming completes
 *
 * @returns A promise that resolves to an HTTP Response object
 *
 * @example Complete API route example
 * ```typescript
 * // app/api/agent/route.ts
 * import { createAgentUIStreamResponse } from 'ai';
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
 *         location: z.string(),
 *       }),
 *       execute: async ({ location }) => {
 *         const weather = await fetchWeather(location);
 *         return weather;
 *       },
 *     },
 *   },
 * });
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
 *     onChunk: async (chunk) => {
 *       // Log each chunk as it streams
 *       console.log('Chunk type:', chunk.type);
 *     },
 *     onFinish: async (message) => {
 *       // Save completed conversation
 *       await db.conversations.create({
 *         messages: [...messages, message],
 *       });
 *     },
 *   });
 * }
 * ```
 */
export async function createAgentUIStreamResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  headers,
  status,
  statusText,
  consumeSseStream,
  ...options
}: {
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
} & UIMessageStreamResponseInit &
  UIMessageStreamOptions<
    UIMessage<MESSAGE_METADATA, never, InferUITools<TOOLS>>
  >): Promise<Response> {
  return createUIMessageStreamResponse({
    headers,
    status,
    statusText,
    consumeSseStream,
    stream: await createAgentUIStream(options),
  });
}
