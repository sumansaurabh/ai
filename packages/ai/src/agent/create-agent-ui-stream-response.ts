/**
 * @file create-agent-ui-stream-response.ts
 * @description Creates a Response object with an agent UI message stream.
 *
 * This file provides a convenience function for creating HTTP Response objects
 * containing agent UI message streams. This is particularly useful for web
 * frameworks like Next.js, Remix, and SvelteKit that work with standard Response objects.
 *
 * The function wraps createAgentUIStream and packages it as a streaming HTTP response
 * with proper headers and encoding (typically Server-Sent Events).
 *
 * @module create-agent-ui-stream-response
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
 * Runs an agent and returns a standard Response object with a UI message stream.
 *
 * This is a convenience function that combines agent execution with HTTP response
 * creation. It's ideal for modern web frameworks that use the standard Fetch API
 * Response interface, such as Next.js App Router, Remix, SvelteKit, and others.
 *
 * The response:
 * - Contains a streaming body with UI message chunks
 * - Uses appropriate headers (Content-Type, Transfer-Encoding, etc.)
 * - Typically encodes as Server-Sent Events (SSE) for browser compatibility
 * - Can be directly returned from API routes
 *
 * Benefits over createAgentUIStream:
 * - Single function call for agent execution + response creation
 * - Automatic HTTP header configuration
 * - Framework-agnostic Response object
 * - Built-in SSE encoding
 *
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The structured output schema type
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages (conversation history + new message)
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional HTTP headers to include in the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to consume the SSE stream (default: false)
 *
 * @returns A Promise resolving to a standard Response object with streaming body
 *
 * @example
 * ```typescript
 * // Next.js App Router API route
 * import { createAgentUIStreamResponse } from 'ai';
 * import { myAgent } from '@/lib/agent';
 *
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages: messages
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and status
 * export async function POST(request: Request) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages: messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Cache-Control': 'no-cache'
 *     },
 *     status: 200,
 *     statusText: 'OK'
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // SvelteKit endpoint
 * import type { RequestHandler } from './$types';
 * import { createAgentUIStreamResponse } from 'ai';
 * import { myAgent } from '$lib/agent';
 *
 * export const POST: RequestHandler = async ({ request }) => {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages: messages
 *   });
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Remix action
 * import { createAgentUIStreamResponse } from 'ai';
 * import { myAgent } from '~/lib/agent';
 *
 * export async function action({ request }: ActionFunctionArgs) {
 *   const { messages } = await request.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages: messages
 *   });
 * }
 * ```
 *
 * @see {@link createAgentUIStream} for lower-level stream creation
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse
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
