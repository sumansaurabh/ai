/**
 * @fileoverview Creates an HTTP Response with an agent UI message stream.
 *
 * This module provides the `createAgentUIStreamResponse` function, which wraps
 * an agent's execution in a standard HTTP Response object. This is useful for
 * server-side routes and API endpoints that need to stream agent output to clients.
 *
 * @module agent/create-agent-ui-stream-response
 * @see {@link createAgentUIStream} for the underlying stream creation
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse integration
 *
 * @example
 * ```typescript
 * // Next.js App Router
 * import { createAgentUIStreamResponse } from 'ai';
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages
 *   });
 * }
 * ```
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
 * Runs an agent and returns an HTTP Response object with a UI message stream.
 *
 * This function combines agent execution with HTTP response creation, making it
 * easy to integrate agents into server-side routes and API endpoints. The response
 * uses Server-Sent Events (SSE) to stream agent output to the client.
 *
 * @template CALL_OPTIONS - Custom options type for the agent call
 * @template TOOLS - ToolSet defining available tools
 * @template OUTPUT - Output schema type for structured generation
 * @template MESSAGE_METADATA - Metadata type for UI messages
 *
 * @param {object} params - Configuration parameters
 * @param {Agent<CALL_OPTIONS, TOOLS, OUTPUT>} params.agent - The agent to execute
 * @param {unknown[]} params.messages - Array of UI messages (will be validated)
 * @param {CALL_OPTIONS} [params.options] - Optional call-specific options
 * @param {Headers} [params.headers] - Custom HTTP headers for the response
 * @param {number} [params.status] - HTTP status code (default: 200)
 * @param {string} [params.statusText] - HTTP status text
 * @param {boolean} [params.consumeSseStream] - Whether to consume the SSE stream
 * @param {UIMessageStreamOptions} params.* - Additional UI stream options
 *
 * @returns {Promise<Response>} An HTTP Response object with streaming body
 *
 * @throws {Error} If message validation fails or agent execution errors occur
 *
 * @example
 * ```typescript
 * // Next.js API route
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value'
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
 *     return createAgentUIStreamResponse({
 *       agent: myAgent,
 *       messages,
 *       options: { temperature: 0.7 }
 *     });
 *   } catch (error) {
 *     return new Response(
 *       JSON.stringify({ error: 'Failed to process request' }),
 *       { status: 500, headers: { 'Content-Type': 'application/json' } }
 *     );
 *   }
 * }
 * ```
 *
 * @see {@link Agent} for agent interface
 * @see {@link createAgentUIStream} for stream-only creation
 * @see {@link pipeAgentUIStreamToResponse} for Node.js integration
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
