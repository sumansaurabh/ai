/**
 * @file pipe-agent-ui-stream-to-response.ts
 * @description Pipes an agent UI message stream to a Node.js ServerResponse.
 *
 * This file provides functionality for streaming agent output directly to Node.js
 * HTTP ServerResponse objects. This is useful for traditional Node.js HTTP servers,
 * Express apps, and Next.js Pages Router API routes.
 *
 * Unlike createAgentUIStreamResponse which returns a standard Response object,
 * this function works with Node.js-specific ServerResponse objects by directly
 * piping the stream to the response and managing headers.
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
 * This function is designed for Node.js HTTP environments where you have access
 * to a ServerResponse object (like Express, Next.js Pages Router, or raw Node.js
 * http server). It runs the agent and streams the results directly to the response.
 *
 * The function:
 * - Runs the agent with the provided messages
 * - Sets appropriate HTTP headers on the response
 * - Pipes the UI message stream to the response body
 * - Handles streaming with proper encoding (typically SSE)
 * - Automatically ends the response when streaming completes
 *
 * Use Cases:
 * - Express.js applications
 * - Next.js Pages Router API routes
 * - Traditional Node.js HTTP servers
 * - Any environment with ServerResponse objects
 *
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The structured output schema type
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.response - The Node.js ServerResponse object to pipe to
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history + new message)
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional HTTP headers to set on the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to consume the SSE stream (default: false)
 *
 * @returns A Promise that resolves when the stream completes
 *
 * @example
 * ```typescript
 * // Express.js
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 * import { myAgent } from './agent';
 *
 * const app = express();
 * app.use(express.json());
 *
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages: messages
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Next.js Pages Router API route
 * import type { NextApiRequest, NextApiResponse } from 'next';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 * import { myAgent } from '@/lib/agent';
 *
 * export default async function handler(
 *   req: NextApiRequest,
 *   res: NextApiResponse
 * ) {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages: messages
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Node.js HTTP server
 * import http from 'node:http';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 * import { myAgent } from './agent';
 *
 * const server = http.createServer(async (req, res) => {
 *   if (req.method === 'POST' && req.url === '/api/chat') {
 *     const body = await parseBody(req);
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent: myAgent,
 *       messages: body.messages,
 *       headers: {
 *         'X-Custom-Header': 'value'
 *       }
 *     });
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and status
 * await pipeAgentUIStreamToResponse({
 *   response: res,
 *   agent: myAgent,
 *   messages: messages,
 *   headers: {
 *     'Cache-Control': 'no-cache',
 *     'X-Agent-Id': myAgent.id
 *   },
 *   status: 200,
 *   statusText: 'OK'
 * });
 * ```
 *
 * @see {@link createAgentUIStreamResponse} for web standard Response objects
 * @see {@link createAgentUIStream} for raw stream access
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
