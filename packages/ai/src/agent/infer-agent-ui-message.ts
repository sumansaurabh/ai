/**
 * @fileoverview Type utilities for inferring agent UI message types.
 *
 * This module provides TypeScript utility types for extracting the UI message
 * type from an agent, which is useful when working with agent UI streams.
 *
 * @module infer-agent-ui-message
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Infers the UI message type from an Agent instance.
 *
 * This utility type extracts the appropriate UIMessage type for an agent,
 * including the tool types that the agent can use. This is particularly
 * useful when working with agent UI streams and ensuring type safety across
 * your application's message handling.
 *
 * The inferred type includes:
 * - User messages
 * - Assistant messages
 * - Tool invocation messages
 * - Tool result messages
 *
 * @typeParam AGENT - The agent type to extract the UI message type from
 *
 * @returns The inferred UIMessage type with agent-specific tool types
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 }),
 *     },
 *   },
 * });
 *
 * // Extract the UI message type
 * type AgentMessage = InferAgentUIMessage<typeof agent>;
 *
 * // Use in message arrays
 * const messages: AgentMessage[] = [
 *   { role: 'user', content: 'What is the weather?' },
 *   { role: 'assistant', content: 'Let me check that for you.' },
 *   {
 *     role: 'tool-invocation',
 *     toolName: 'getWeather', // Type-safe: must be a valid tool
 *     toolCallId: '1',
 *     args: { location: 'San Francisco' },
 *   },
 *   {
 *     role: 'tool-result',
 *     toolName: 'getWeather',
 *     toolCallId: '1',
 *     result: { temp: 72 },
 *   },
 * ];
 * ```
 *
 * @example
 * ```typescript
 * // Building type-safe chat interfaces
 * import { Agent, InferAgentUIMessage } from 'ai';
 *
 * function createChatHandler<A extends Agent>(agent: A) {
 *   type Message = InferAgentUIMessage<A>;
 *   const conversationHistory: Message[] = [];
 *
 *   return {
 *     async sendMessage(content: string) {
 *       // Add user message
 *       const userMessage: Message = {
 *         role: 'user',
 *         content,
 *       };
 *       conversationHistory.push(userMessage);
 *
 *       // Generate response
 *       const stream = await agent.stream({
 *         messages: conversationHistory as any,
 *       });
 *
 *       // Process stream and update history
 *       for await (const chunk of stream.toUIMessageStream()) {
 *         // Type-safe message handling
 *         if (chunk.type === 'message') {
 *           conversationHistory.push(chunk.message);
 *         }
 *       }
 *     },
 *     getHistory(): Message[] {
 *       return [...conversationHistory];
 *     },
 *   };
 * }
 *
 * const chatHandler = createChatHandler(agent);
 * await chatHandler.sendMessage('Hello!');
 * ```
 *
 * @example
 * ```typescript
 * // Type-safe message filtering
 * import { InferAgentUIMessage } from 'ai';
 *
 * function filterToolMessages<A extends Agent>(
 *   agent: A,
 *   messages: InferAgentUIMessage<A>[]
 * ) {
 *   return messages.filter(
 *     msg => msg.role === 'tool-invocation' || msg.role === 'tool-result'
 *   );
 * }
 *
 * const toolMessages = filterToolMessages(agent, messages);
 * ```
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
