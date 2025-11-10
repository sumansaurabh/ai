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
 * @template CALL_OPTIONS - Custom options type for agent calls
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured outputs
 * @template MESSAGE_METADATA - Custom metadata type for UI messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages
 * @param params.options - Optional custom call options for the agent
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Optional flag to consume SSE stream
 *
 * @returns A promise that resolves to an HTTP Response object with streaming body
 *
 * @remarks
 * This function is designed for web frameworks and edge runtimes that use the
 * standard Web Response API (Next.js App Router, Vercel Edge Functions, Cloudflare Workers, etc.).
 *
 * The response body is a Server-Sent Events (SSE) stream that can be consumed
 * by frontend clients using EventSource or fetch with streaming.
 *
 * @example
 * Next.js App Router API route:
 * ```typescript
 * import { createAgentUIStreamResponse } from '@ai-sdk/agent';
 * import { ToolLoopAgent } from '@ai-sdk/agent';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: { ... }
 * });
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages
 *   });
 * }
 * ```
 *
 * @example
 * With custom headers and status:
 * ```typescript
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent,
 *     messages,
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
 * Vercel Edge Function:
 * ```typescript
 * import { createAgentUIStreamResponse } from '@ai-sdk/agent';
 *
 * export const config = { runtime: 'edge' };
 *
 * export default async function handler(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages
 *   });
 * }
 * ```
 *
 * @see {@link createAgentUIStream} for the underlying stream creation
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
