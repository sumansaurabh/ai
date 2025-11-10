/**
 * Agent Type Inference Module
 *
 * This module provides utility types for inferring types from agent configurations.
 *
 * @module infer-agent-tools
 */

import { Agent } from './agent';

/**
 * Infers the tools type from an Agent.
 *
 * This utility type extracts the TOOLS type parameter from an Agent type,
 * enabling type-safe tool usage when working with agent instances.
 *
 * @template AGENT - The agent type to infer tools from
 *
 * @returns The tools type if AGENT is an Agent, otherwise never
 *
 * @remarks
 * This is useful when you need to:
 * - Get the tool types from an agent instance
 * - Create type-safe wrappers around agents
 * - Build higher-order functions that work with agents
 * - Ensure type consistency across your codebase
 *
 * @example
 * ```typescript
 * import { ToolLoopAgent, InferAgentTools } from 'ai';
 * import { openai } from '@ai-sdk/openai';
 * import { z } from 'zod';
 *
 * const agent = new ToolLoopAgent({
 *   model: openai('gpt-4'),
 *   tools: {
 *     search: {
 *       description: 'Search for information',
 *       parameters: z.object({
 *         query: z.string(),
 *       }),
 *       execute: async ({ query }) => {
 *         return await searchDatabase(query);
 *       },
 *     },
 *     calculate: {
 *       description: 'Perform calculations',
 *       parameters: z.object({
 *         expression: z.string(),
 *       }),
 *       execute: async ({ expression }) => {
 *         return eval(expression);
 *       },
 *     },
 *   },
 * });
 *
 * // Infer the tools type from the agent
 * type AgentTools = InferAgentTools<typeof agent>;
 * // Type is: { search: Tool<...>, calculate: Tool<...> }
 *
 * // Use it to create type-safe functions
 * function logToolCalls(tools: AgentTools) {
 *   console.log('Available tools:', Object.keys(tools));
 * }
 *
 * logToolCalls(agent.tools);
 * ```
 *
 * @example
 * ```typescript
 * // Create a wrapper function that maintains type safety
 * async function executeAgentWithLogging<A extends Agent>(
 *   agent: A,
 *   prompt: string,
 * ): Promise<{ result: string; tools: InferAgentTools<A> }> {
 *   console.log('Executing agent...');
 *
 *   const result = await agent.generate({ prompt });
 *
 *   console.log('Agent completed');
 *
 *   return {
 *     result: result.text,
 *     tools: agent.tools,
 *   };
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Build a tool registry
 * class AgentRegistry {
 *   private agents: Map<string, Agent> = new Map();
 *
 *   register<A extends Agent>(name: string, agent: A) {
 *     this.agents.set(name, agent);
 *   }
 *
 *   getTools<A extends Agent>(name: string): InferAgentTools<A> | undefined {
 *     const agent = this.agents.get(name) as A | undefined;
 *     return agent?.tools as InferAgentTools<A> | undefined;
 *   }
 * }
 * ```
 */
export type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
