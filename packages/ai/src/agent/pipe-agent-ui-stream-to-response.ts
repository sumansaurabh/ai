/**
 * Pipe Agent UI Stream to Response Module
 *
 * This module provides a function for piping agent UI message streams directly
 * to Node.js ServerResponse objects, useful for Node.js HTTP servers and frameworks
 * like Express.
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
 * This function runs an agent and pipes its UI message stream directly to a
 * Node.js ServerResponse object. This is useful for integrating agents into
 * Node.js HTTP servers, Express applications, or other Node.js-based frameworks.
 *
 * @template CALL_OPTIONS - Optional call-specific options type
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.response - The Node.js ServerResponse object to pipe to
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages (conversation history)
 * @param params.options - Optional call-specific options to pass to the agent
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to format as Server-Sent Events stream
 * @param params.uiMessageStreamOptions - Options for customizing the UI message stream
 *
 * @returns A promise that resolves when the stream is set up (not when it completes)
 *
 * @remarks
 * Unlike `createAgentUIStreamResponse` which returns a Web API Response object,
 * this function directly pipes to a Node.js ServerResponse. Use this when:
 * - Working with Node.js HTTP servers
 * - Using Express or similar Node.js frameworks
 * - You need direct access to the ServerResponse object
 *
 * The function handles:
 * - Setting appropriate response headers
 * - Streaming the agent output
 * - Proper stream cleanup and error handling
 *
 * @example
 * ```typescript
 * // Express.js example
 * import express from 'express';
 * import { ToolLoopAgent, pipeAgentUIStreamToResponse } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const app = express();
 * app.use(express.json());
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant.',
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
 * // Node.js HTTP server example
 * import { createServer } from 'node:http';
 * import { ToolLoopAgent, pipeAgentUIStreamToResponse } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 * });
 *
 * const server = createServer(async (req, res) => {
 *   if (req.url === '/api/chat' && req.method === 'POST') {
 *     const body = await readBody(req);
 *     const { messages } = JSON.parse(body);
 *
 *     await pipeAgentUIStreamToResponse({
 *       response: res,
 *       agent,
 *       messages,
 *       headers: {
 *         'Access-Control-Allow-Origin': '*',
 *       },
 *     });
 *   }
 * });
 *
 * server.listen(3000);
 * ```
 *
 * @example
 * ```typescript
 * // With Server-Sent Events
 * await pipeAgentUIStreamToResponse({
 *   response: res,
 *   agent,
 *   messages,
 *   consumeSseStream: true, // Format as SSE
 *   headers: {
 *     'Cache-Control': 'no-cache',
 *     'Connection': 'keep-alive',
 *   },
 * });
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
