/**
 * @fileoverview
 * Pipes an agent UI message stream to a Node.js ServerResponse.
 *
 * This module provides the `pipeAgentUIStreamToResponse` function for streaming
 * agent output directly to Node.js HTTP ServerResponse objects. This is useful
 * for Node.js frameworks and custom servers that don't use the Web Response API.
 *
 * @module pipe-agent-ui-stream-to-response
 *
 * @example Express.js integration
 * ```typescript
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const app = express();
 * app.use(express.json());
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { weatherTool },
 * });
 *
 * app.post('/api/agent', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages,
 *   });
 * });
 * ```
 *
 * @example Fastify integration
 * ```typescript
 * import Fastify from 'fastify';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const fastify = Fastify();
 *
 * fastify.post('/api/agent', async (request, reply) => {
 *   const { messages } = request.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: reply.raw, // Use raw Node.js response
 *     agent: myAgent,
 *     messages,
 *   });
 * });
 * ```
 *
 * @example Node.js HTTP server
 * ```typescript
 * import http from 'http';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const server = http.createServer(async (req, res) => {
 *   if (req.method === 'POST' && req.url === '/api/agent') {
 *     const messages = await parseBody(req);
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent: myAgent,
 *       messages,
 *     });
 *   }
 * });
 * ```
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
 * This function runs an agent and streams its output directly to a Node.js
 * HTTP ServerResponse. It's designed for use with Node.js frameworks like
 * Express, Fastify, or the built-in HTTP server.
 *
 * The function:
 * 1. Runs the agent and creates a UI message stream
 * 2. Sets appropriate response headers for streaming
 * 3. Pipes the stream to the response object
 * 4. Handles stream completion and errors
 *
 * @typeParam CALL_OPTIONS - Custom options type for the agent
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.response - The Node.js ServerResponse to pipe to
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history)
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional custom HTTP headers
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to use Server-Sent Events format
 * @param params.onChunk - Optional callback invoked for each streamed chunk
 * @param params.onFinish - Optional callback invoked when streaming completes
 *
 * @returns A promise that resolves when streaming is complete
 *
 * @example Complete Express example with error handling
 * ```typescript
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const app = express();
 * app.use(express.json());
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     search: {
 *       description: 'Search the web',
 *       parameters: z.object({ query: z.string() }),
 *       execute: async ({ query }) => searchWeb(query),
 *     },
 *   },
 * });
 *
 * app.post('/api/agent', async (req, res) => {
 *   try {
 *     const { messages } = req.body;
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent,
 *       messages,
 *       headers: {
 *         'X-Custom-Header': 'value',
 *       },
 *       onChunk: async (chunk) => {
 *         console.log('Streaming chunk:', chunk.type);
 *       },
 *       onFinish: async (message) => {
 *         console.log('Streaming complete');
 *       },
 *     });
 *   } catch (error) {
 *     res.status(500).json({ error: 'Internal server error' });
 *   }
 * });
 *
 * app.listen(3000);
 * ```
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
