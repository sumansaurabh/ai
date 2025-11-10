/**
 * Agent UI Stream Response Module
 *
 * This module provides a function for creating HTTP Response objects with
 * agent UI message streams, making it easy to integrate agents into web APIs
 * and server endpoints.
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
 * Creates an HTTP Response object with an agent UI message stream.
 *
 * This function runs an agent and returns a standard HTTP Response object
 * that streams the agent's output. This is ideal for API endpoints in frameworks
 * like Next.js, Express, or any environment that supports the Web Response API.
 *
 * @template CALL_OPTIONS - Optional call-specific options type
 * @template TOOLS - The set of tools available to the agent
 * @template OUTPUT - The output schema type for structured generation
 * @template MESSAGE_METADATA - Custom metadata type for messages
 *
 * @param params - Configuration object
 * @param params.agent - The agent to run
 * @param params.messages - The input UI messages (conversation history)
 * @param params.options - Optional call-specific options to pass to the agent
 * @param params.headers - Optional HTTP headers for the response
 * @param params.status - Optional HTTP status code (default: 200)
 * @param params.statusText - Optional HTTP status text
 * @param params.consumeSseStream - Whether to consume as Server-Sent Events stream
 * @param params.uiMessageStreamOptions - Options for customizing the UI message stream
 *
 * @returns A promise that resolves to an HTTP Response object with the UI message stream
 *
 * @remarks
 * The response is streamed using the appropriate format based on the consumeSseStream option:
 * - If true: Formatted as Server-Sent Events (SSE)
 * - If false: Streamed as newline-delimited JSON
 *
 * This is the easiest way to integrate agents into web APIs, as it handles:
 * - Response creation and streaming setup
 * - Proper content-type headers
 * - Stream formatting (SSE or JSON)
 * - Error handling
 *
 * @example
 * ```typescript
 * // Next.js App Router (app/api/chat/route.ts)
 * import { ToolLoopAgent, createAgentUIStreamResponse } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   instructions: 'You are a helpful assistant.',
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
 * return createAgentUIStreamResponse({
 *   agent,
 *   messages,
 *   headers: {
 *     'X-Custom-Header': 'value',
 *   },
 *   status: 200,
 *   consumeSseStream: true, // Use Server-Sent Events
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With agent call options
 * return createAgentUIStreamResponse({
 *   agent: agentWithOptions,
 *   messages,
 *   options: {
 *     userId: '123',
 *     sessionId: 'abc',
 *   },
 * });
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
