/**
 * @fileoverview
 * Pipes agent UI stream to Node.js ServerResponse.
 *
 * This module provides integration between agents and Node.js HTTP servers,
 * allowing agent streams to be piped directly to ServerResponse objects.
 *
 * @module agent/pipe-agent-ui-stream-to-response
 */

import { ServerResponse } from 'node:http';
import { UIMessageStreamOptions } from '../generate-text';
import { Output } from '../generate-text/output';
import { ToolSet } from '../generate-text/tool-set';
import { pipeUIMessageStreamToResponse } from '../ui-message-stream';
import { UIMessageStreamResponseInit } from '../ui-message-stream/ui-message-stream-response-init';
import { InferUITools, UIMessage } from '../ui/ui-messages';
import { Agent } from './agent';
import { createAgentUIStream } from './create-agent-ui-stream';

/**
 * Pipes an agent UI message stream to a Node.js ServerResponse object.
 *
 * This function is specifically designed for Node.js HTTP servers (including Express,
 * Fastify, and Next.js Pages Router). It runs the agent, creates a UI message stream,
 * and pipes it directly to the provided ServerResponse with appropriate headers.
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The type of structured output from the agent
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.response - Node.js ServerResponse object to pipe the stream to
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages from the chat
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional custom HTTP headers
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to consume as SSE stream
 * @param params.onChunk - Optional callback for each stream chunk
 * @param params.onFinish - Optional callback when streaming completes
 *
 * @returns A promise that resolves when piping is initiated (not when streaming completes)
 *
 * @throws {Error} If message validation fails or the agent execution fails
 *
 * @example
 * ```typescript
 * // Next.js Pages Router API route
 * import { ToolLoopAgent, pipeAgentUIStreamToResponse } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import type { NextApiRequest, NextApiResponse } from 'next';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { /* ... *\/ }
 * });
 *
 * export default async function handler(
 *   req: NextApiRequest,
 *   res: NextApiResponse
 * ) {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Express.js handler
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const app = express();
 *
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value'
 *     }
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With callbacks for monitoring
 * await pipeAgentUIStreamToResponse({
 *   response: res,
 *   agent: myAgent,
 *   messages,
 *   onChunk: async (chunk) => {
 *     // Log each chunk as it's sent
 *     console.log('Streaming chunk:', chunk);
 *   },
 *   onFinish: async ({ message, finishReason }) => {
 *     console.log('Stream complete:', finishReason);
 *     // Save to database
 *     await db.messages.create({
 *       content: message.content,
 *       timestamp: new Date()
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Node.js HTTP server
 * import { createServer } from 'node:http';
 *
 * const server = createServer(async (req, res) => {
 *   if (req.method === 'POST' && req.url === '/api/chat') {
 *     let body = '';
 *     req.on('data', chunk => { body += chunk; });
 *     req.on('end', async () => {
 *       const { messages } = JSON.parse(body);
 *
 *       await pipeAgentUIStreamToResponse({
 *         response: res,
 *         agent: myAgent,
 *         messages
 *       });
 *     });
 *   }
 * });
 *
 * server.listen(3000);
 * ```
 *
 * @see {@link createAgentUIStream} for just the stream without response piping
 * @see {@link createAgentUIStreamResponse} for Web API Response objects
 * @see {@link Agent.stream} for the underlying agent streaming method
 */
export async function pipeAgentUIStreamToResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  response,
  headers,
  status,
  statusText,
  consumeSseStream,
  ...options
}: {
  response: ServerResponse;
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
} & UIMessageStreamResponseInit &
  UIMessageStreamOptions<
    UIMessage<MESSAGE_METADATA, never, InferUITools<TOOLS>>
  >): Promise<void> {
  pipeUIMessageStreamToResponse({
    response,
    headers,
    status,
    statusText,
    consumeSseStream,
    stream: await createAgentUIStream(options),
  });
}
