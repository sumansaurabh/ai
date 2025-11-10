/**
 * @fileoverview Pipe an agent UI message stream to a Node.js ServerResponse.
 *
 * This module provides functionality to stream agent output directly to a
 * Node.js ServerResponse object, useful for traditional Node.js HTTP servers
 * and frameworks like Express.
 *
 * @module pipe-agent-ui-stream-to-response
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
 * This function runs an agent and directly writes the streaming output to a
 * Node.js HTTP response object. This is useful when working with traditional
 * Node.js HTTP servers or frameworks like Express that use ServerResponse.
 *
 * The stream is formatted as Server-Sent Events (SSE) by default for efficient
 * real-time updates to the client.
 *
 * @typeParam CALL_OPTIONS - Custom options type for agent invocation
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Optional metadata type for messages
 *
 * @param params - Configuration for piping the agent stream
 * @param params.response - The Node.js ServerResponse object to pipe to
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
 * @returns A promise that resolves when the stream starts (not when it completes)
 *
 * @example
 * ```typescript
 * // Express.js route handler
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse, ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const app = express();
 * app.use(express.json());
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
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages,
 *   });
 * });
 *
 * app.listen(3000);
 * ```
 *
 * @example
 * ```typescript
 * // Node.js HTTP server
 * import http from 'node:http';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const server = http.createServer(async (req, res) => {
 *   if (req.method === 'POST' && req.url === '/api/chat') {
 *     let body = '';
 *     req.on('data', chunk => { body += chunk; });
 *     req.on('end', async () => {
 *       const { messages } = JSON.parse(body);
 *
 *       await pipeAgentUIStreamToResponse({
 *         response: res,
 *         agent,
 *         messages,
 *       });
 *     });
 *   } else {
 *     res.statusCode = 404;
 *     res.end('Not Found');
 *   }
 * });
 *
 * server.listen(3000);
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and callbacks
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Cache-Control': 'no-cache',
 *     },
 *     onChunk: (chunk) => {
 *       if (chunk.type === 'tool-call') {
 *         console.log(`Tool called: ${chunk.toolName}`);
 *       }
 *     },
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Error handling with Express
 * app.post('/api/chat', async (req, res) => {
 *   try {
 *     const { messages } = req.body;
 *
 *     if (!messages || !Array.isArray(messages)) {
 *       res.status(400).json({ error: 'Invalid messages' });
 *       return;
 *     }
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent,
 *       messages,
 *     });
 *   } catch (error) {
 *     console.error('Agent error:', error);
 *     if (!res.headersSent) {
 *       res.status(500).json({ error: 'Internal server error' });
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With authentication middleware
 * import { authenticate } from './auth';
 *
 * app.post('/api/chat',
 *   authenticate,
 *   async (req, res) => {
 *     const { messages } = req.body;
 *     const userId = req.user.id;
 *
 *     // Create agent with user context
 *     const agent = new ToolLoopAgent({
 *       model: openai('gpt-4'),
 *       tools: { /* ... *\/ },
 *       experimental_context: { userId },
 *     });
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent,
 *       messages,
 *     });
 *   }
 * );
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
