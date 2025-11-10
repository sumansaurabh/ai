/**
 * @fileoverview Create a Response object with an agent UI message stream.
 *
 * This module provides functionality to run an agent and return a Response object
 * with a UI message stream, suitable for API routes and serverless functions.
 *
 * @module create-agent-ui-stream-response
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
 * Runs an agent and returns a Response object with a UI message stream.
 *
 * This function creates a Web API Response object containing an agent's
 * streaming output, formatted for consumption by frontend applications.
 * The response uses Server-Sent Events (SSE) by default for efficient
 * real-time updates.
 *
 * Use this in API routes, Edge Functions, or serverless endpoints to
 * stream agent responses to your frontend.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Optional metadata type for messages
 *
 * @param params - Configuration for the agent response
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages
 * @param params.options - Optional custom options for the agent call
 * @param params.headers - Optional additional HTTP headers
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Optional callback to consume the SSE stream
 * @param params.onChunk - Optional callback for each stream chunk
 * @param params.onMessage - Optional callback for complete messages
 *
 * @returns A promise that resolves to a Response object
 *
 * @example
 * ```typescript
 * // Next.js App Router API route
 * import { createAgentUIStreamResponse, ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 }),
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
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Edge Function with custom headers
 * export const config = { runtime: 'edge' };
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Cache-Control': 'no-cache',
 *     },
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With callbacks for logging
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
 *     onChunk: (chunk) => {
 *       if (chunk.type === 'tool-call') {
 *         console.log(`Tool called: ${chunk.toolName}`);
 *       }
 *     },
 *     onMessage: (message) => {
 *       // Log complete messages
 *       console.log('Complete message:', message);
 *     },
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Serverless function with error handling
 * export async function POST(request: Request) {
 *   try {
 *     const { messages } = await request.json();
 *
 *     if (!messages || !Array.isArray(messages)) {
 *       return new Response('Invalid messages', { status: 400 });
 *     }
 *
 *     return await createAgentUIStreamResponse({
 *       agent,
 *       messages,
 *     });
 *   } catch (error) {
 *     console.error('Agent error:', error);
 *     return new Response('Internal server error', { status: 500 });
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Frontend usage with fetch
 * async function sendMessage(content: string) {
 *   const response = await fetch('/api/chat', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({
 *       messages: [
 *         ...conversationHistory,
 *         { role: 'user', content },
 *       ],
 *     }),
 *   });
 *
 *   const reader = response.body?.getReader();
 *   const decoder = new TextDecoder();
 *
 *   while (true) {
 *     const { done, value } = await reader!.read();
 *     if (done) break;
 *
 *     const chunk = decoder.decode(value);
 *     // Process SSE chunks
 *     console.log(chunk);
 *   }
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
