import { Agent } from './agent';

/**
 * Type utility to infer the tools type from an agent.
 *
 * @typeParam AGENT - The agent type to extract tools from
 *
 * @remarks
 * This utility type extracts the `TOOLS` type parameter from an {@link Agent} type.
 * It's useful when you need to work with the tools type without explicitly
 * specifying it, enabling better type inference and reducing code duplication.
 *
 * **Use Cases:**
 * - Type-safe tool result handling
 * - Creating helper functions that work with agent tools
 * - Building UI components that display tool information
 * - Type guards for tool validation
 * - Generic functions that operate on agent tools
 *
 * **How It Works:**
 * The type uses conditional type inference to extract the `TOOLS` type parameter
 * from the `Agent<CALL_OPTIONS, TOOLS, OUTPUT>` interface. If the input type
 * is not an Agent, it returns `never`.
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from 'ai';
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
 *     sendEmail: {
 *       description: 'Send an email',
 *       parameters: z.object({
 *         to: z.string(),
 *         subject: z.string(),
 *       }),
 *       execute: async ({ to, subject }) => ({ sent: true }),
 *     },
 *   },
 * });
 *
 * // Infer the tools type
 * type AgentTools = InferAgentTools<typeof agent>;
 * // AgentTools is now: {
 * //   getWeather: { ... },
 * //   sendEmail: { ... }
 * // }
 *
 * // Use the inferred type
 * function getToolNames(tools: AgentTools): string[] {
 *   return Object.keys(tools);
 * }
 *
 * const toolNames = getToolNames(agent.tools);
 * console.log(toolNames); // ['getWeather', 'sendEmail']
 * ```
 *
 * @example
 * ```typescript
 * // Type-safe tool result handling
 * import { InferAgentTools } from 'ai';
 *
 * type MyAgentTools = InferAgentTools<typeof myAgent>;
 *
 * function handleToolResult(
 *   toolName: keyof MyAgentTools,
 *   result: any
 * ) {
 *   switch (toolName) {
 *     case 'getWeather':
 *       // TypeScript knows this is a weather tool
 *       console.log('Temperature:', result.temp);
 *       break;
 *     case 'sendEmail':
 *       // TypeScript knows this is an email tool
 *       console.log('Email sent:', result.sent);
 *       break;
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Generic function that works with any agent's tools
 * import { Agent, InferAgentTools } from 'ai';
 *
 * function logAgentTools<A extends Agent>(agent: A) {
 *   type Tools = InferAgentTools<A>;
 *   const tools = agent.tools as Tools;
 *
 *   console.log('Available tools:');
 *   for (const [name, tool] of Object.entries(tools)) {
 *     console.log(`  - ${name}: ${tool.description}`);
 *   }
 * }
 *
 * logAgentTools(myAgent);
 * ```
 *
 * @example
 * ```typescript
 * // Building a UI component
 * import { InferAgentTools } from 'ai';
 *
 * type AgentTools = InferAgentTools<typeof agent>;
 *
 * function ToolList({ tools }: { tools: AgentTools }) {
 *   return (
 *     <ul>
 *       {Object.entries(tools).map(([name, tool]) => (
 *         <li key={name}>
 *           <strong>{name}</strong>: {tool.description}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 *
 * // Usage
 * <ToolList tools={agent.tools} />
 * ```
 *
 * @example
 * ```typescript
 * // Type guard for tool validation
 * import { InferAgentTools } from 'ai';
 *
 * type AgentTools = InferAgentTools<typeof agent>;
 *
 * function isValidToolName(
 *   name: string,
 *   tools: AgentTools
 * ): name is keyof AgentTools {
 *   return name in tools;
 * }
 *
 * const toolName = 'getWeather';
 * if (isValidToolName(toolName, agent.tools)) {
 *   // TypeScript knows toolName is a valid key
 *   const tool = agent.tools[toolName];
 *   console.log(tool.description);
 * }
 * ```
 *
 * @see {@link Agent} for the agent interface
 * @see {@link InferAgentUIMessage} for inferring UI message types
 * @see {@link ToolSet} for the tool set type
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
