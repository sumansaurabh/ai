/**
 * @fileoverview Type utility for inferring agent UI message types.
 *
 * This module provides the `InferAgentUIMessage` type utility, which extracts
 * the UI message type from an Agent. This is particularly useful when working
 * with frontend UI components that need to handle messages in a type-safe manner.
 *
 * @module agent/infer-agent-ui-message
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentTools} for inferring tool types
 * @see {@link UIMessage} for UI message structure
 *
 * @example
 * ```typescript
 * import { InferAgentUIMessage } from 'ai';
 *
 * const myAgent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: { search: searchTool }
 * });
 *
 * // Infer the UI message type
 * type MyAgentMessage = InferAgentUIMessage<typeof myAgent>;
 *
 * // Use in React components
 * function ChatMessage({ message }: { message: MyAgentMessage }) {
 *   // Type-safe message handling
 * }
 * ```
 */

import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Type utility to extract the UI message type from an Agent.
 *
 * This utility combines several type transformations:
 * 1. Extracts the tools from the agent using InferAgentTools
 * 2. Converts tools to UI tool types using InferUITools
 * 3. Creates a UIMessage type with the appropriate tool types
 *
 * The resulting type can be used to ensure type safety when working with
 * UI messages in frontend components, particularly when handling tool calls
 * and tool results in a chat interface.
 *
 * @template AGENT - The agent type to extract UI message types from
 *
 * @returns A UIMessage type configured for the agent's tools
 *
 * @example
 * ```typescript
 * // Create an agent with tools
 * const weatherAgent = new ToolLoopAgent({
 *   model: openai('gpt-4-turbo'),
 *   tools: {
 *     getWeather: tool({
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72 })
 *     }),
 *     getForecast: tool({
 *       description: 'Get forecast',
 *       parameters: z.object({ city: z.string(), days: z.number() }),
 *       execute: async ({ city, days }) => ({ forecast: [] })
 *     })
 *   }
 * });
 *
 * // Infer the UI message type
 * type WeatherMessage = InferAgentUIMessage<typeof weatherAgent>;
 *
 * // Use in React component
 * function ChatInterface({ messages }: { messages: WeatherMessage[] }) {
 *   return (
 *     <div>
 *       {messages.map((msg, i) => (
 *         <div key={i}>
 *           {msg.role === 'user' && <UserMessage content={msg.content} />}
 *           {msg.role === 'assistant' && (
 *             <AssistantMessage
 *               content={msg.content}
 *               toolCalls={msg.toolCalls}
 *             />
 *           )}
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Use with useChat hook
 * import { useChat } from 'ai/react';
 *
 * const myAgent = new ToolLoopAgent({ /* ... */ });
 * type AgentMessage = InferAgentUIMessage<typeof myAgent>;
 *
 * function ChatComponent() {
 *   const { messages } = useChat({
 *     api: '/api/chat'
 *   }) as { messages: AgentMessage[] };
 *
 *   // Type-safe access to message properties
 *   return <div>{/* render messages */}</div>;
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentTools} for extracting tool types
 * @see {@link UIMessage} for message structure details
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
