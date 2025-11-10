# Agent System Architecture

This document provides a deep dive into the architecture and design principles of the AI SDK agent system.

## Table of Contents

- [Overview](#overview)
- [Core Components](#core-components)
- [Execution Flow](#execution-flow)
- [Type System](#type-system)
- [Streaming Architecture](#streaming-architecture)
- [Design Principles](#design-principles)
- [Extension Points](#extension-points)

## Overview

The agent system is built around a **tool loop pattern** where an AI model iteratively:
1. Generates a response (potentially with tool calls)
2. Executes requested tools
3. Feeds tool results back to the model
4. Repeats until a completion condition is met

This architecture enables complex, multi-step AI workflows while maintaining type safety and extensibility.

## Core Components

### 1. Agent Interface (`agent.ts`)

The `Agent` interface is the core abstraction that defines the contract for all agents:

```typescript
interface Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  
  generate(options: AgentCallParameters<CALL_OPTIONS>): Promise<GenerateTextResult<TOOLS, OUTPUT>>;
  stream(options: AgentCallParameters<CALL_OPTIONS>): Promise<StreamTextResult<TOOLS, OUTPUT>>;
}
```

**Key Design Decisions:**

- **Version Field**: Enables backwards compatibility as the interface evolves
- **Generic Type Parameters**: Provides full type safety for tools, options, and outputs
- **Dual Methods**: Both `generate()` (blocking) and `stream()` (streaming) for different use cases
- **Immutable Properties**: `readonly` ensures agents are predictable and thread-safe

### 2. ToolLoopAgent (`tool-loop-agent.ts`)

The standard implementation of the Agent interface. It orchestrates the tool loop:

```typescript
class ToolLoopAgent<CALL_OPTIONS, TOOLS, OUTPUT> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  private readonly settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>;
  
  async generate(options: AgentCallParameters<CALL_OPTIONS>): Promise<GenerateTextResult<TOOLS, OUTPUT>> {
    return generateText(await this.prepareCall(options));
  }
  
  async stream(options: AgentCallParameters<CALL_OPTIONS>): Promise<StreamTextResult<TOOLS, OUTPUT>> {
    return streamText(await this.prepareCall(options));
  }
}
```

**Responsibilities:**

- Store and manage agent configuration
- Prepare call parameters by merging settings and options
- Delegate to `generateText()` or `streamText()` for execution
- Provide type-safe access to tools and configuration

### 3. Settings System (`tool-loop-agent-settings.ts`)

Comprehensive configuration type that extends `CallSettings`:

```typescript
type ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT> = CallSettings & {
  model: LanguageModel;
  tools?: TOOLS;
  stopWhen?: StopCondition<TOOLS> | Array<StopCondition<TOOLS>>;
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<TOOLS>;
  onFinish?: ToolLoopAgentOnFinishCallback<TOOLS>;
  prepareStep?: PrepareStepFunction<TOOLS>;
  prepareCall?: (options) => MaybePromiseLike<PreparedSettings>;
  // ... many more options
};
```

**Design Patterns:**

- **Composition over Inheritance**: Extends `CallSettings` to reuse model parameters
- **Optional Everything**: All fields except `model` are optional with sensible defaults
- **Callback Hooks**: Lifecycle callbacks for monitoring and customization
- **Preparation Functions**: `prepareCall` and `prepareStep` for dynamic behavior

## Execution Flow

### Generate Flow (Non-Streaming)

```
User Call
    ↓
agent.generate({ prompt, options })
    ↓
prepareCall() - Merge settings + options
    ↓
generateText() - Start tool loop
    ↓
┌─────────────────────────────────────┐
│  Tool Loop (in generateText)        │
│                                     │
│  1. prepareStep() - Customize step  │
│  2. Call LLM with messages          │
│  3. onStepFinish() callback         │
│  4. Check stop conditions           │
│  5. Execute tool calls              │
│  6. Add results to messages         │
│  7. Repeat from step 1              │
└─────────────────────────────────────┘
    ↓
onFinish() callback
    ↓
Return GenerateTextResult
```

### Stream Flow (Streaming)

```
User Call
    ↓
agent.stream({ prompt, options })
    ↓
prepareCall() - Merge settings + options
    ↓
streamText() - Start streaming tool loop
    ↓
┌─────────────────────────────────────┐
│  Streaming Tool Loop                │
│                                     │
│  1. prepareStep() - Customize step  │
│  2. Stream LLM response             │
│     ├─ Emit text deltas             │
│     ├─ Emit tool calls              │
│     └─ Emit step completions        │
│  3. onStepFinish() callback         │
│  4. Check stop conditions           │
│  5. Execute tool calls              │
│  6. Add results to messages         │
│  7. Repeat from step 1              │
└─────────────────────────────────────┘
    ↓
onFinish() callback
    ↓
Return StreamTextResult with async iterables
```

### Stop Conditions

The loop terminates when **any** of these conditions are met:

1. **Finish Reason**: LLM returns a finish reason other than `'tool-calls'`
   - `'stop'`: Natural completion
   - `'length'`: Max tokens reached
   - `'content-filter'`: Content filtered
   - `'error'`: Error occurred

2. **Missing Execute Function**: A tool is called but has no `execute` function

3. **Tool Approval Required**: A tool call requires user approval (when configured)

4. **Stop Condition Met**: Custom `stopWhen` condition returns `true`
   - Default: `stepCountIs(20)` - prevents infinite loops
   - Common: `noToolCallsIn(n)` - stops if no tools called recently

## Type System

### Type Parameter Flow

The agent system uses three main type parameters that flow through the entire system:

```typescript
Agent<CALL_OPTIONS, TOOLS, OUTPUT>
  ↓
ToolLoopAgent<CALL_OPTIONS, TOOLS, OUTPUT>
  ↓
ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>
  ↓
generateText<TOOLS, OUTPUT>() / streamText<TOOLS, OUTPUT>()
  ↓
GenerateTextResult<TOOLS, OUTPUT> / StreamTextResult<TOOLS, OUTPUT>
```

**Type Parameters:**

1. **CALL_OPTIONS**: Custom options for each agent call
   - Use `never` if no custom options needed
   - Enables per-call customization without changing agent configuration

2. **TOOLS**: The tool set type
   - Inferred from the `tools` object
   - Provides type-safe tool calls and results
   - Used for UI message typing

3. **OUTPUT**: Structured output schema type
   - Use `never` if no structured output
   - Enables type-safe access to `result.output`

### Type Inference Utilities

```typescript
// Extract tools type from agent
type MyTools = InferAgentTools<typeof agent>;

// Extract UI message type from agent
type MyMessage = InferAgentUIMessage<typeof agent>;

// Extract UI tools for message typing
type MyUITools = InferUITools<MyTools>;
```

These utilities enable type-safe usage without manually specifying complex types.

## Streaming Architecture

### Stream Types

The agent system provides multiple stream types for different use cases:

1. **Text Stream**: Raw text deltas
   ```typescript
   for await (const chunk of result.textStream) {
     process.stdout.write(chunk);
   }
   ```

2. **Full Stream**: All events (text, tools, steps)
   ```typescript
   for await (const event of result.fullStream) {
     switch (event.type) {
       case 'text-delta': ...
       case 'tool-call': ...
       case 'step-finish': ...
     }
   }
   ```

3. **UI Message Stream**: Formatted for frontend consumption
   ```typescript
   const uiStream = result.toUIMessageStream();
   for await (const message of uiStream) {
     updateUI(message);
   }
   ```

### Stream Conversion Pipeline

```
LLM Stream (provider-specific)
    ↓
StreamTextResult (standardized)
    ↓
toUIMessageStream() - Convert to UI format
    ↓
AsyncIterableStream<UIMessageChunk>
    ↓
createUIMessageStreamResponse() - HTTP Response
    ↓
Server-Sent Events (SSE) to client
```

### UI Streaming Functions

Three convenience functions for different environments:

1. **`createAgentUIStream()`**: Core stream creation
   - Validates messages
   - Converts to model format
   - Returns async iterable

2. **`createAgentUIStreamResponse()`**: Web Response API
   - For Next.js App Router, Edge Functions, Cloudflare Workers
   - Returns standard `Response` object with SSE stream

3. **`pipeAgentUIStreamToResponse()`**: Node.js ServerResponse
   - For Express, Fastify, raw Node.js http
   - Pipes to `ServerResponse` object

## Design Principles

### 1. Type Safety First

Every component is fully typed with generics flowing through the system. This provides:
- Compile-time error detection
- IntelliSense and autocomplete
- Refactoring safety
- Self-documenting code

### 2. Composition over Configuration

The agent system favors composition:
- Small, focused interfaces
- Reusable components
- Extensible through callbacks and hooks
- No deep inheritance hierarchies

### 3. Sensible Defaults

Every optional parameter has a sensible default:
- `stopWhen`: `stepCountIs(20)` prevents infinite loops
- `toolChoice`: `'auto'` lets model decide
- `temperature`, `maxTokens`, etc. from model defaults

### 4. Progressive Disclosure

Simple things are simple, complex things are possible:
- Basic usage requires minimal configuration
- Advanced features available through optional parameters
- Escape hatches for custom behavior

### 5. Framework Agnostic

The core agent system has no framework dependencies:
- Works with any LLM provider
- Compatible with any web framework
- Usable in Node.js, Edge, or browser environments

### 6. Observability Built-In

Monitoring and debugging are first-class concerns:
- `onStepFinish` for per-step monitoring
- `onFinish` for final metrics
- Token usage tracking
- Telemetry support

## Extension Points

### 1. Custom Agents

Implement the `Agent` interface for custom behavior:

```typescript
class MyCustomAgent implements Agent<never, MyTools, never> {
  readonly version = 'agent-v1';
  readonly id = 'custom-agent';
  readonly tools = { ... };
  
  async generate(options) {
    // Custom implementation
  }
  
  async stream(options) {
    // Custom implementation
  }
}
```

### 2. Custom Stop Conditions

Create reusable stop conditions:

```typescript
function tokenLimitReached(maxTokens: number): StopCondition<any> {
  let totalTokens = 0;
  return (result) => {
    totalTokens += result.usage.totalTokens;
    return totalTokens >= maxTokens;
  };
}
```

### 3. Tool Middleware

Wrap tool execution with middleware:

```typescript
function withLogging<T extends ToolSet>(tools: T): T {
  return Object.fromEntries(
    Object.entries(tools).map(([name, tool]) => [
      name,
      {
        ...tool,
        execute: async (args, context) => {
          console.log(`Calling ${name} with`, args);
          const result = await tool.execute(args, context);
          console.log(`${name} returned`, result);
          return result;
        }
      }
    ])
  ) as T;
}
```

### 4. Custom Callbacks

Implement sophisticated monitoring:

```typescript
class AgentMonitor {
  private metrics = new Map();
  
  onStepFinish = async (step) => {
    this.metrics.set(`step-${step.stepNumber}`, {
      tokens: step.usage.totalTokens,
      duration: step.duration,
      toolCalls: step.toolCalls.length
    });
  };
  
  onFinish = async (result) => {
    await this.sendToAnalytics({
      totalSteps: result.steps.length,
      totalTokens: result.totalUsage.totalTokens,
      stepMetrics: Array.from(this.metrics.values())
    });
  };
}
```

## Performance Considerations

### Memory Management

- **Streaming**: Use `stream()` for long responses to reduce memory usage
- **Message History**: Limit conversation history to prevent context overflow
- **Tool Results**: Keep tool results concise; avoid returning large data

### Token Optimization

- **Stop Conditions**: Set reasonable limits to prevent excessive token usage
- **Max Tokens**: Configure `maxOutputTokens` per step
- **Model Selection**: Use appropriate models (GPT-3.5 vs GPT-4) based on task complexity

### Latency Optimization

- **Parallel Tool Execution**: Tools are executed in parallel when possible
- **Streaming**: Start displaying results before completion
- **Caching**: Cache expensive tool results when appropriate

## Security Considerations

### Tool Execution

- **Validation**: Always validate tool parameters with schemas
- **Sandboxing**: Execute tools in isolated environments when possible
- **Rate Limiting**: Implement rate limits on expensive operations
- **Permissions**: Use `activeTools` to restrict tool access based on user permissions

### Input Validation

- **Message Validation**: UI messages are validated before processing
- **Schema Validation**: Tool parameters are validated against schemas
- **Sanitization**: Sanitize user inputs before passing to tools

### Output Safety

- **Content Filtering**: Monitor for inappropriate content in callbacks
- **Error Handling**: Don't expose sensitive error details to users
- **Logging**: Be careful not to log sensitive information

## Future Directions

### Planned Enhancements

- **Multi-Agent Coordination**: Built-in support for agent collaboration
- **Persistent State**: Save and resume agent conversations
- **Advanced Routing**: Automatic agent selection based on task
- **Tool Discovery**: Dynamic tool loading and registration
- **Performance Profiling**: Built-in performance analysis tools

### Experimental Features

Current experimental features that may become stable:

- `experimental_telemetry`: Comprehensive telemetry and tracing
- `experimental_context`: Shared context for tool execution
- `experimental_repairToolCall`: Automatic tool call repair

## Conclusion

The agent system architecture prioritizes:
- **Type Safety**: Full TypeScript support with inference
- **Flexibility**: Extensible through composition and callbacks
- **Performance**: Streaming and optimization built-in
- **Developer Experience**: Simple API with powerful capabilities
- **Production Ready**: Observability, error handling, and security

This architecture enables building sophisticated AI applications while maintaining code quality and developer productivity.
