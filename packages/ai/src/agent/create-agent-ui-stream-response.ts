import { UIMessageStreamOptions } from '../generate-text';
import { Output } from '../generate-text/output';
import { ToolSet } from '../generate-text/tool-set';
import { createUIMessageStreamResponse } from '../ui-message-stream';
import { UIMessageStreamResponseInit } from '../ui-message-stream/ui-message-stream-response-init';
import { InferUITools, UIMessage } from '../ui/ui-messages';
import { Agent } from './agent';
import { createAgentUIStream } from './create-agent-ui-stream';

/**
 * Runs the agent and returns a Response object with a UI message stream.
 *
 * This function is designed for use in web frameworks like Next.js, where you need to
 * return a Response object from API routes. It automatically handles streaming the
 * agent's output as Server-Sent Events (SSE) or other streaming formats.
 *
 * @template CALL_OPTIONS - The type of call-specific options
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The type of structured output
 * @template MESSAGE_METADATA - The type of metadata attached to messages
 *
 * @param agent - The agent to run
 * @param messages - The input UI messages
 * @param options - Optional call-specific options to pass to the agent
 * @param headers - HTTP headers to include in the response
 * @param status - HTTP status code (default: 200)
 * @param statusText - HTTP status text
 * @param consumeSseStream - Whether to consume the SSE stream
 * @param uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves to a Response object with the streaming body
 *
 * @example
 * ```typescript
 * // Next.js App Router API Route
 * import { createAgentUIStreamResponse } from 'ai';
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages,
 *   });
 * }
 * ```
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
