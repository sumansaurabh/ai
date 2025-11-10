/**
 * @fileoverview Pipes agent UI message stream to Node.js ServerResponse.
 *
 * This module provides the `pipeAgentUIStreamToResponse` function for integrating
 * agents with Node.js HTTP servers and frameworks that use Node's ServerResponse
 * objects (like Express, Fastify, Next.js Pages Router, etc.).
 *
 * @module agent/pipe-agent-ui-stream-to-response
 * @see {@link createAgentUIStream} for the underlying stream creation
 * @see {@link createAgentUIStreamResponse} for standard Response object creation
 *
 * @example
 * ```typescript
 * // Express route
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * app.post('/api/chat', async (req, res) => {
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages: req.body.messages
 *   });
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
 * Pipes an agent's UI message stream directly to a Node.js ServerResponse object.
 *
 * This function is designed for Node.js-based frameworks and servers that use
 * ServerResponse objects. It handles the complete flow of executing the agent
 * and streaming the response with proper headers and SSE formatting.
 *
 * @template CALL_OPTIONS - Custom options type for the agent call
 * @template TOOLS - ToolSet defining available tools
 * @template OUTPUT - Output schema type for structured generation
 * @template MESSAGE_METADATA - Metadata type for UI messages
 *
 * @param {object} params - Configuration parameters
 * @param {ServerResponse} params.response - Node.js ServerResponse to pipe the stream to
 * @param {Agent<CALL_OPTIONS, TOOLS, OUTPUT>} params.agent - The agent to execute
 * @param {unknown[]} params.messages - Array of UI messages (will be validated)
 * @param {CALL_OPTIONS} [params.options] - Optional call-specific options
 * @param {Headers} [params.headers] - Custom HTTP headers for the response
 * @param {number} [params.status] - HTTP status code (default: 200)
 * @param {string} [params.statusText] - HTTP status text
 * @param {boolean} [params.consumeSseStream] - Whether to consume the SSE stream
 * @param {UIMessageStreamOptions} params.* - Additional UI stream options
 *
 * @returns {Promise<void>} Resolves when the stream is fully piped
 *
 * @throws {Error} If message validation fails or agent execution errors occur
 *
 * @example
 * ```typescript
 * // Express.js
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const app = express();
 * app.use(express.json());
 *
 * app.post('/api/chat', async (req, res) => {
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages: req.body.messages
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Next.js Pages Router
 * import type { NextApiRequest, NextApiResponse } from 'next';
 * import { pipeAgentUIStreamToResponse } from 'ai';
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
 *     messages,
 *     options: { temperature: 0.8 }
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Fastify
 * import Fastify from 'fastify';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const fastify = Fastify();
 *
 * fastify.post('/api/chat', async (request, reply) => {
 *   await pipeAgentUIStreamToResponse({
 *     response: reply.raw,
 *     agent: myAgent,
 *     messages: request.body.messages
 *   });
 * });
 * ```
 *
 * @see {@link Agent} for agent interface
 * @see {@link createAgentUIStreamResponse} for standard Response objects
 * @see {@link createAgentUIStream} for stream-only creation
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
