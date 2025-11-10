import { InferUITools, UIMessage } from '../ui/ui-messages';
import { InferAgentTools } from './infer-agent-tools';

/**
 * Utility type to infer the UI message type from an agent.
 *
 * @template AGENT - The agent type to extract UI message type from
 *
 * @remarks
 * This type helper creates a properly typed UIMessage based on an agent's tools.
 * It's particularly useful when building UI components or API routes that need
 * to work with agent messages in a type-safe manner.
 *
 * The inferred type includes:
 * - Proper tool call types based on the agent's tools
 * - Tool result types matching the tool definitions
 * - Message roles and content types
 *
 * @example
 * Basic usage:
 * ```typescript
 * import { ToolLoopAgent, InferAgentUIMessage } from '@ai-sdk/agent';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     getWeather: {
 *       description: 'Get weather',
 *       parameters: z.object({ city: z.string() }),
 *       execute: async ({ city }) => ({ temp: 72 })
 *     }
 *   }
 * });
 *
 * // Infer the UI message type
 * type ChatMessage = InferAgentUIMessage<typeof agent>;
 *
 * // Use in your application
 * const messages: ChatMessage[] = [
 *   { role: 'user', content: 'What is the weather?' },
 *   {
 *     role: 'assistant',
 *     content: '',
 *     toolInvocations: [{
 *       toolCallId: '1',
 *       toolName: 'getWeather',
 *       args: { city: 'San Francisco' },
 *       result: { temp: 72 }
 *     }]
 *   }
 * ];
 * ```
 *
 * @example
 * In a React component:
 * ```typescript
 * import { InferAgentUIMessage } from '@ai-sdk/agent';
 * import { myAgent } from './agent';
 *
 * type Message = InferAgentUIMessage<typeof myAgent>;
 *
 * function ChatComponent({ messages }: { messages: Message[] }) {
 *   return (
 *     <div>
 *       {messages.map((msg, i) => (
 *         <div key={i}>
 *           <strong>{msg.role}:</strong> {msg.content}
 *           {msg.toolInvocations?.map(tool => (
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
 * In an API route:
 * ```typescript
 * import { InferAgentUIMessage, createAgentUIStreamResponse } from '@ai-sdk/agent';
 * import { myAgent } from './agent';
 *
 * type Message = InferAgentUIMessage<typeof myAgent>;
 *
 * export async function POST(req: Request) {
 *   const { messages }: { messages: Message[] } = await req.json();
 *
 *   return createAgentUIStreamResponse({
 *     agent: myAgent,
 *     messages
 *   });
 * }
 * ```
 *
 * @see {@link InferAgentTools} for inferring just the tools type
 * @see {@link UIMessage} for the base UI message type
 */
export type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
