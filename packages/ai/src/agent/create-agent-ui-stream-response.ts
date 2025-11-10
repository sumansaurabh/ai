/**
 * @fileoverview
 * Creates an HTTP Response with agent UI message stream.
 *
 * This module provides a convenience function for creating HTTP Response objects
 * with proper headers and streaming for agent-based chat applications.
 *
 * @module agent/create-agent-ui-stream-response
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
 * Runs an agent and returns an HTTP Response with a UI message stream.
 *
 * This is a convenience function that combines {@link createAgentUIStream} with
 * response creation, making it easy to use agents in API routes and serverless
 * functions. The response is configured with appropriate headers for streaming
 * and can be returned directly from Next.js API routes, Express handlers, etc.
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The type of structured output from the agent
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages from the chat
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional custom HTTP headers to include in the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to consume as SSE stream
 * @param params.onChunk - Optional callback for each stream chunk
 * @param params.onFinish - Optional callback when streaming completes
 *
 * @returns A promise resolving to an HTTP Response object with streaming body
 *
 * @throws {Error} If message validation fails or the agent execution fails
 *
 * @example
 * ```typescript
 * // Next.js App Router API route
 * import { ToolLoopAgent, createAgentUIStreamResponse } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... *\/ }
 * });
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and callbacks
 * export async function POST(req: Request) {
 *   const { messages, userId } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     headers: {
 *       'X-User-Id': userId,
 *       'X-Agent-Version': '1.0'
 *     },
 *     onFinish: async ({ message }) => {
 *       // Save to database
 *       await db.messages.create({
 *         userId,
 *         content: message.content,
 *         timestamp: new Date()
 *       });
 *     }
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With error handling
 * export async function POST(req: Request) {
 *   try {
 *     const { messages } = await req.json();
 *
 *     return await createAgentUIStreamResponse({
 *       agent,
 *       messages,
 *       status: 200
 *     });
 *   } catch (error) {
 *     console.error('Agent error:', error);
 *     return new Response(
 *       JSON.stringify({ error: 'Failed to process request' }),
 *       { status: 500, headers: { 'Content-Type': 'application/json' } }
 *     );
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Express.js handler
 * import express from 'express';
 *
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   const response = await createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages
 *   });
 *
 *   // Copy headers from Response to Express response
 *   response.headers.forEach((value, key) => {
 *     res.setHeader(key, value);
 *   });
 *
 *   // Pipe the body
 *   if (response.body) {
 *     const reader = response.body.getReader();
 *     while (true) {
 *       const { done, value } = await reader.read();
 *       if (done) break;
 *       res.write(value);
 *     }
 *   }
 *   res.end();
 * });
 * ```
 *
 * @see {@link createAgentUIStream} for just the stream without Response wrapper
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse integration
 * @see {@link Agent.stream} for the underlying agent streaming method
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
