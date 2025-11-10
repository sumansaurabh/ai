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
 * Pipes the agent UI message stream to a Node.js ServerResponse object.
 *
 * This function is designed for use with Node.js HTTP servers (Express, Fastify, etc.)
 * where you need to pipe the agent's streaming output directly to a ServerResponse object.
 *
 * @template CALL_OPTIONS - The type of call-specific options
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The type of structured output
 * @template MESSAGE_METADATA - The type of metadata attached to messages
 *
 * @param response - The Node.js ServerResponse object to pipe to
 * @param agent - The agent to run
 * @param messages - The input UI messages
 * @param options - Optional call-specific options to pass to the agent
 * @param headers - HTTP headers to include in the response
 * @param status - HTTP status code (default: 200)
 * @param statusText - HTTP status text
 * @param consumeSseStream - Whether to consume the SSE stream
 * @param uiMessageStreamOptions - Additional options for the UI message stream
 *
 * @returns A promise that resolves when the stream is complete
 *
 * @example
 * ```typescript
 * // Express.js route
 * import { pipeAgentUIStreamToResponse } from 'ai';
 *
 * app.post('/api/chat', async (req, res) => {
 *   await pipeAgentUIStreamToResponse({
 *     response: res,
 *     agent: myAgent,
 *     messages: req.body.messages,
 *   });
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
