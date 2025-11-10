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
 * @typeParam CALL_OPTIONS - Type of custom options for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Type of metadata attached to messages
 *
 * @param params - Configuration object
 * @param params.response - The Node.js ServerResponse object to pipe to
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages representing the conversation history
 * @param params.options - Optional custom options for the agent call
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Optional function to consume SSE stream
 * @param params.uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves when the stream is fully piped
 *
 * @remarks
 * This function is designed for use with Node.js HTTP servers and frameworks that
 * use the native `ServerResponse` object, such as:
 *
 * - **Express.js**: Route handlers
 * - **Next.js Pages Router**: API routes
 * - **Fastify**: Route handlers (with adapter)
 * - **Native Node.js HTTP server**: Request handlers
 * - **Koa**: Context response (with adapter)
 *
 * The function:
 * 1. Creates a UI message stream using {@link createAgentUIStream}
 * 2. Sets appropriate HTTP headers on the ServerResponse
 * 3. Pipes the stream to the response object
 * 4. Handles stream completion and errors
 *
 * **Response Format:**
 * The response uses Server-Sent Events (SSE) format by default, with the
 * content type set to `text/event-stream; charset=utf-8`.
 *
 * **Important Notes:**
 * - This function does NOT call `response.end()` - the stream handles that
 * - Do not write to the response after calling this function
 * - The response will be automatically closed when the stream completes
 * - Errors in the stream will be handled and the response will be closed
 *
 * @example
 * ```typescript
 * // Express.js example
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
 *   tools: myTools,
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
 * // Next.js Pages Router API route
 * import type { NextApiRequest, NextApiResponse } from 'next';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * export default async function handler(
 *   req: NextApiRequest,
 *   res: NextApiResponse
 * ) {
 *   if (req.method !== 'POST') {
 *     return res.status(405).json({ error: 'Method not allowed' });
 *   }
 *
 *   const { messages } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages,
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Native Node.js HTTP server
 * import { createServer } from 'http';
 * import { pipeAgentUIStreamToResponse } from 'ai';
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
 *         messages,
 *       });
 *     });
 *   } else {
 *     res.writeHead(404);
 *     res.end('Not found');
 *   }
 * });
 *
 * server.listen(3000);
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and options
 * app.post('/api/chat', async (req, res) => {
 *   const { messages, userId, context } = req.body;
 *
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages,
 *     options: { userId, context },
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Access-Control-Allow-Origin': '*',
 *     },
 *     status: 200,
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With error handling
 * app.post('/api/chat', async (req, res) => {
 *   try {
 *     const { messages } = req.body;
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent: myAgent,
 *       messages,
 *     });
 *   } catch (error) {
 *     console.error('Agent error:', error);
 *     if (!res.headersSent) {
 *       res.status(500).json({ error: 'Failed to process request' });
 *     }
 *   }
 * });
 * ```
 *
 * @example
 * ```typescript
 * // Fastify example (with adapter)
 * import Fastify from 'fastify';
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * const fastify = Fastify();
 *
 * fastify.post('/api/chat', async (request, reply) => {
 *   const { messages } = request.body;
 *
 *   // Fastify uses reply.raw to access the native ServerResponse
 *   await pipeAgentUIStreamToResponse({
 *     response: reply.raw,
 *     agent: myAgent,
 *     messages,
 *   });
 *
 *   // Tell Fastify we're handling the response
 *   return reply.hijack();
 * });
 *
 * fastify.listen({ port: 3000 });
 * ```
 *
 * @throws {Error} If message validation fails
 * @throws {Error} If agent execution fails
 * @throws {Error} If the response has already been sent
 *
 * @see {@link createAgentUIStream} for the underlying stream creation
 * @see {@link createAgentUIStreamResponse} for Response object alternative
 * @see {@link Agent.stream} for the agent streaming method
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
