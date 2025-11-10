import { UIMessageStreamOptions } from '../generate-text';
import { Output } from '../generate-text/output';
import { ToolSet } from '../generate-text/tool-set';
import { createUIMessageStreamResponse } from '../ui-message-stream';
import { UIMessageStreamResponseInit } from '../ui-message-stream/ui-message-stream-response-init';
import { InferUITools, UIMessage } from '../ui/ui-messages';
import { Agent } from './agent';
import { createAgentUIStream } from './create-agent-ui-stream';

/**
 * Runs an agent and returns a Response object with a UI message stream.
 *
 * @typeParam CALL_OPTIONS - Type of custom options for the agent call
 * @typeParam TOOLS - The set of tools available to the agent
 * @typeParam OUTPUT - The structured output schema
 * @typeParam MESSAGE_METADATA - Type of metadata attached to messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - Array of UI messages representing the conversation history
 * @param params.options - Optional custom options for the agent call
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Optional function to consume SSE stream
 * @param params.uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves to a Response object with the streaming body
 *
 * @remarks
 * This is a convenience function that combines {@link createAgentUIStream} with
 * Response creation. It's designed for use in web frameworks that expect a Response
 * object, such as:
 *
 * - **Next.js App Router**: API routes and Server Actions
 * - **Remix**: Loaders and Actions
 * - **SvelteKit**: Endpoints
 * - **Cloudflare Workers**: Request handlers
 * - **Deno Deploy**: HTTP handlers
 *
 * The function:
 * 1. Creates a UI message stream using {@link createAgentUIStream}
 * 2. Wraps it in a Response object with appropriate headers
 * 3. Returns the Response ready to be sent to the client
 *
 * **Response Format:**
 * The response uses Server-Sent Events (SSE) format by default, which allows
 * streaming data to the client in real-time. The content type is set to
 * `text/event-stream; charset=utf-8`.
 *
 * **Custom Headers:**
 * You can provide custom headers that will be merged with the default headers.
 * Common use cases:
 * - CORS headers
 * - Cache control
 * - Custom metadata
 *
 * @example
 * ```typescript
 * // Next.js App Router API route
 * import { createAgentUIStreamResponse } from 'ai';
 * import { ToolLoopAgent } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: myTools,
 * });
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom headers and status
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     headers: {
 *       'X-Custom-Header': 'value',
 *       'Access-Control-Allow-Origin': '*',
 *     },
 *     status: 200,
 *     statusText: 'OK',
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom call options
 * type MyOptions = { userId: string; context: string };
 *
 * export async function POST(req: Request) {
 *   const { messages, userId, context } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *     options: { userId, context },
 *   });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Remix loader example
 * import type { LoaderFunction } from '@remix-run/node';
 *
 * export const loader: LoaderFunction = async ({ request }) => {
 *   const url = new URL(request.url);
 *   const query = url.searchParams.get('q');
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages: [
 *       { role: 'user', content: query || 'Hello' },
 *     ],
 *   });
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Cloudflare Workers example
 * export default {
 *   async fetch(request: Request): Promise<Response> {
 *     if (request.method !== 'POST') {
 *       return new Response('Method not allowed', { status: 405 });
 *     }
 *
 *     const { messages } = await request.json();
 *
 *     return createAgentUIStreamResponse({
 *       agent: myAgent,
 *       messages,
 *       headers: {
 *         'Access-Control-Allow-Origin': '*',
 *       },
 *     });
 *   },
 * };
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
 *     });
 *   } catch (error) {
 *     console.error('Agent error:', error);
 *     return new Response(
 *       JSON.stringify({ error: 'Failed to process request' }),
 *       {
 *         status: 500,
 *         headers: { 'Content-Type': 'application/json' },
 *       }
 *     );
 *   }
 * }
 * ```
 *
 * @throws {Error} If message validation fails
 * @throws {Error} If agent execution fails
 *
 * @see {@link createAgentUIStream} for the underlying stream creation
 * @see {@link pipeAgentUIStreamToResponse} for Node.js ServerResponse integration
 * @see {@link Agent.stream} for the agent streaming method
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
