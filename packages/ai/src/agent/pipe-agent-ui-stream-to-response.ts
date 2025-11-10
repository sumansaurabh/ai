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
 * Pipes an agent's UI message stream to a Node.js ServerResponse object.
 *
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured outputs
 * @template MESSAGE_METADATA - Custom metadata type for UI messages
 *
 * @param params - Configuration object
 * @param params.response - The Node.js ServerResponse object to pipe to
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Optional flag to consume SSE stream
 *
 * @returns A promise that resolves when the stream is set up (not when it completes)
 *
 * @remarks
 * This function is designed for Node.js HTTP servers and frameworks that use
 * the Node.js ServerResponse API (Express, Fastify, raw Node.js http, etc.).
 *
 * The response is streamed as Server-Sent Events (SSE) and can be consumed
 * by frontend clients using EventSource or fetch with streaming.
 *
 * Unlike {@link createAgentUIStreamResponse}, this function works with Node.js's
 * ServerResponse instead of the Web Response API.
 *
 * @example
 * Express.js route:
 * ```typescript
 * import express from 'express';
 * import { pipeAgentUIStreamToResponse } from '@ai-sdk/agent';
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 *
 * const app = express();
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... }
 * });
 *
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages
 *   });
 * });
 * ```
 *
 * @example
 * With custom headers:
 * ```typescript
 * app.post('/api/chat', async (req, res) => {
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Cache-Control': 'no-cache'
 *     }
 *   });
 * });
 * ```
 *
 * @example
 * Raw Node.js HTTP server:
 * ```typescript
 * import http from 'node:http';
 * import { pipeAgentUIStreamToResponse } from '@ai-sdk/agent';
 *
 * const server = http.createServer(async (req, res) => {
 *   if (req.url === '/api/chat' && req.method === 'POST') {
 *     let body = '';
 *     req.on('data', chunk => body += chunk);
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
 * ```
 *
 * @example
 * Fastify route:
 * ```typescript
 * import Fastify from 'fastify';
 * import { pipeAgentUIStreamToResponse } from '@ai-sdk/agent';
 *
 * const fastify = Fastify();
 *
 * fastify.post('/api/chat', async (request, reply) => {
 *   const { messages } = request.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: reply.raw,
 *     agent: myAgent,
 *     messages
 *   });
 * });
 * ```
 *
 * @see {@link createAgentUIStreamResponse} for Web Response API (Next.js, Edge)
 * @see {@link createAgentUIStream} for the underlying stream creation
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
