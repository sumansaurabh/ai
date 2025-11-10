import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Type utility to infer the UI message type from an agent.
 *
 * @typeParam AGENT - The agent type to extract UI message type from
 *
 * @remarks
 * This utility type constructs the appropriate {@link UIMessage} type for an agent
 * by extracting its tools and converting them to UI tool format. It's essential
 * for type-safe UI integration with agents.
 *
 * **What It Does:**
 * 1. Extracts the tools type from the agent using {@link InferAgentTools}
 * 2. Converts the tools to UI tool format using `InferUITools`
 * 3. Constructs a `UIMessage` type with the UI tools
 *
 * **Use Cases:**
 * - Type-safe message handling in UI components
 * - Building chat interfaces with React, Vue, or other frameworks
 * - Validating message structure before sending to agent
 * - Creating type-safe hooks and utilities for UI integration
 * - Ensuring consistency between agent tools and UI representation
 *
 * **Message Structure:**
 * The inferred type will be a `UIMessage` with:
 * - `role`: 'user' | 'assistant' | 'system'
 * - `content`: string or array of content parts
 * - `toolInvocations`: Array of tool invocations (typed based on agent tools)
 * - `metadata`: Optional metadata (defaults to `never`)
 * - `data`: Optional data (defaults to `never`)
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * // Define an agent with tools
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather for a location',
 *       parameters: z.object({ location: z.string() }),
 *       execute: async ({ location }) => ({ temp: 72 }),
 *     },
 *   },
 * });
 *
 * // Infer the UI message type
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * // Use the type for type-safe messages
 * const messages: Message[] = [
 *   {
 *     role: 'user',
 *     content: 'What is the weather in Tokyo?',
 *   },
 *   {
 *     role: 'assistant',
 *     content: 'Let me check that for you.',
 *     toolInvocations: [
 *       {
 *         state: 'call',
 *         toolCallId: '1',
 *         toolName: 'getWeather',
 *         args: { location: 'Tokyo' },
 *       },
 *     ],
 *   },
 * ];
 * ```
 *
 * @example
 * ```typescript
 * // React component with type-safe messages
 * import { InferAgentUIMessage } from 'ai';
 * import { useState } from 'react';
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * function ChatComponent() {
 *   const [messages, setMessages] = useState<Message[]>([]);
 *
 *   const addMessage = (message: Message) => {
 *     setMessages(prev => [...prev, message]);
 *   };
 *
 *   return (
 *     <div>
 *       {messages.map((message, i) => (
 *         <div key={i}>
 *           <strong>{message.role}:</strong> {message.content}
 *           {message.toolInvocations?.map(tool => (
 *             <div key={tool.toolCallId}>
 *               Tool: {tool.toolName}
 *             </div>
 *           ))}
 *         </div>
 *       ))}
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
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * function validateMessage(message: unknown): message is Message {
 *   if (typeof message !== 'object' || message === null) {
 *     return false;
 *   }
 *
 *   const msg = message as any;
 *   return (
 *     ['user', 'assistant', 'system'].includes(msg.role) &&
 *     (typeof msg.content === 'string' || Array.isArray(msg.content))
 *   );
 * }
 *
 * // Usage
 * const rawMessage = JSON.parse(request.body);
 * if (validateMessage(rawMessage)) {
 *   // TypeScript knows this is a valid Message
 *   console.log(rawMessage.role);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Custom hook with inferred types
 * import { InferAgentUIMessage } from 'ai';
 * import { useState, useCallback } from 'react';
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * function useAgentChat() {
 *   const [messages, setMessages] = useState<Message[]>([]);
 *   const [isLoading, setIsLoading] = useState(false);
 *
 *   const sendMessage = useCallback(async (content: string) => {
 *     const userMessage: Message = {
 *       role: 'user',
 *       content,
 *     };
 *
 *     setMessages(prev => [...prev, userMessage]);
 *     setIsLoading(true);
 *
 *     try {
 *       const response = await fetch('/api/chat', {
 *         method: 'POST',
 *         body: JSON.stringify({ messages: [...messages, userMessage] }),
 *       });
 *
 *       // Handle streaming response...
 *     } finally {
 *       setIsLoading(false);
 *     }
 *   }, [messages]);
 *
 *   return { messages, sendMessage, isLoading };
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Generic message handler
 * import { Agent, InferAgentUIMessage } from 'ai';
 *
 * async function handleAgentMessages<A extends Agent>(
 *   agent: A,
 *   messages: InferAgentUIMessage<A>[]
 * ) {
 *   const stream = await createAgentUIStream({
 *     agent,
 *     messages,
 *   });
 *
 *   for await (const chunk of stream) {
 *     console.log(chunk);
 *   }
 * }
 *
 * // Usage with any agent
 * await handleAgentMessages(myAgent, myMessages);
 * ```
 *
 * @example
 * ```typescript
 * // Message builder utility
 * import { InferAgentUIMessage } from 'ai';
 *
 * type Message = InferAgentUIMessage<typeof agent>;
 *
 * class MessageBuilder {
 *   private messages: Message[] = [];
 *
 *   addUser(content: string): this {
 *     this.messages.push({ role: 'user', content });
 *     return this;
 *   }
 *
 *   addAssistant(content: string): this {
 *     this.messages.push({ role: 'assistant', content });
 *     return this;
 *   }
 *
 *   build(): Message[] {
 *     return this.messages;
 *   }
 * }
 *
 * // Usage
 * const messages = new MessageBuilder()
 *   .addUser('Hello')
 *   .addAssistant('Hi there!')
 *   .addUser('How are you?')
 *   .build();
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentTools} for inferring agent tools
 * @see {@link UIMessage} for the UI message type
 * @see {@link createAgentUIStream} for creating UI streams
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
