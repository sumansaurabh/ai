/**
 * @file infer-agent-ui-message.ts
 * @description Type utility for inferring UI message types from an Agent.
 *
 * This file provides a TypeScript utility type that infers the correct UIMessage
 * type for an agent based on its tools. This ensures type safety when working
 * with UI messages in agent-powered chat interfaces.
 *
 * The inferred type includes:
 * - Tool call message types with proper tool names
 * - Tool result message types
 * - User and assistant message types
 * - All properly typed based on the agent's tool set
 *
 * @module infer-agent-ui-message
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Utility type that infers the UIMessage type for an agent.
 *
 * This type extracts the agent's tools and generates the appropriate UIMessage
 * type with all tool-related message types properly configured. This is essential
 * for building type-safe chat interfaces where messages can contain tool calls
 * and tool results.
 *
 * The resulting type includes:
 * - User messages (role: 'user')
 * - Assistant messages (role: 'assistant')
 * - Tool call messages with agent-specific tool names
 * - Tool result messages with correct tool name types
 *
 * Type Safety Benefits:
 * - Tool names are validated against the agent's actual tools
 * - Tool call arguments match the tool's parameter schema
 * - Tool results are properly typed
 * - Full autocomplete support in IDEs
 *
 * @template AGENT - The agent type to infer UI message types from
 *
 * @returns A UIMessage type configured for the agent's tools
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
 *     weather: {
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72 })
 *     }
 *   }
 * });
 *
 * // Infer message type from agent
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * // Type-safe message creation
 * const userMessage: Message = {
 *   role: 'user',
 *   content: 'What is the weather?'
 * };
 *
 * const toolCallMessage: Message = {
 *   role: 'assistant',
 *   content: [
 *     {
 *       type: 'tool-call',
 *       toolCallId: '1',
 *       toolName: 'weather', // Type-checked against agent tools
 *       args: { city: 'SF' }
 *     }
 *   ]
 * };
 *
 * const toolResultMessage: Message = {
 *   role: 'tool',
 *   content: [
 *     {
 *       type: 'tool-result',
 *       toolCallId: '1',
 *       toolName: 'weather', // Type-checked
 *       result: { temp: 72 }
 *     }
 *   ]
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Using with React components
 * import { InferAgentUIMessage } from 'ai';
 *
 * function ChatInterface<AGENT extends Agent>({
 *   agent,
 *   messages,
 *   onSendMessage
 * }: {
 *   agent: AGENT;
 *   messages: InferAgentUIMessage<AGENT>[];
 *   onSendMessage: (content: string) => void;
 * }) {
 *   return (
 *     <div>
 *       {messages.map((message, i) => (
 *         <MessageDisplay key={i} message={message} />
 *       ))}
 *       <MessageInput onSend={onSendMessage} />
 *     </div>
 *   );
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Type-safe message validation
 * import { InferAgentUIMessage } from 'ai';
 *
 * function validateMessages<AGENT extends Agent>(
 *   agent: AGENT,
 *   messages: unknown[]
 * ): messages is InferAgentUIMessage<AGENT>[] {
 *   // Validation logic here
 *   return messages.every(msg => isValidMessage(msg, agent.tools));
 * }
 *
 * const isValid = validateMessages(agent, inputMessages);
 * if (isValid) {
 *   // TypeScript knows inputMessages are properly typed
 *   await agent.generate({ messages: inputMessages });
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Using with createAgentUIStream
 * import { createAgentUIStream, InferAgentUIMessage } from 'ai';
 *
 * async function streamAgentResponse(
 *   messages: InferAgentUIMessage<typeof myAgent>[]
 * ) {
 *   const stream = await createAgentUIStream({
 *     agent: myAgent,
 *     messages: messages // Type-safe
 *   });
 *
 *   for await (const chunk of stream) {
 *     console.log(chunk);
 *   }
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentTools} for inferring just the tools type
 * @see {@link UIMessage} for the base UI message type
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
