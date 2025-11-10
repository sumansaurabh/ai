# Agent Module Architecture

This document describes the architecture and design principles of the Agent module in the Vercel AI SDK.

## Table of Contents

- [Overview](#overview)
- [Design Principles](#design-principles)
- [Architecture Diagram](#architecture-diagram)
- [Core Components](#core-components)
- [Data Flow](#data-flow)
- [Extension Points](#extension-points)
- [Performance Considerations](#performance-considerations)

## Overview

The Agent module provides a flexible abstraction for building AI agents that can:

1. Execute multi-step reasoning with tool calls
2. Stream responses in real-time
3. Generate structured outputs
4. Integrate seamlessly with UI frameworks

The architecture is designed to be:
- **Extensible**: Easy to implement custom agent behaviors
- **Type-safe**: Full TypeScript support with inference
- **Framework-agnostic**: Works with any JavaScript framework
- **Streaming-first**: Built for real-time user experiences

## Design Principles

### 1. Interface-Based Design

The `Agent` interface defines a contract that all agents must implement:

```typescript
interface Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  generate(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;
  stream(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
```

This allows for:
- Multiple agent implementations
- Version compatibility tracking
- Consistent API across different agent types

### 2. Composition Over Inheritance

Rather than using deep inheritance hierarchies, the agent module uses composition:

- **Settings objects** configure behavior
- **Callback functions** extend functionality
- **Utility functions** compose features

### 3. Separation of Concerns

The module is organized into distinct responsibilities:

- **Agent Interface** (`agent.ts`): Defines the contract
- **Tool Loop Implementation** (`tool-loop-agent.ts`): Implements the tool loop pattern
- **UI Integration** (`create-agent-ui-stream.ts`, etc.): Handles UI framework integration
- **Type Utilities** (`infer-agent-tools.ts`, etc.): Provides type inference helpers

### 4. Streaming-First Architecture

All agent operations support streaming by default:

- Non-streaming (`generate`) is built on top of streaming primitives
- Streaming enables real-time user feedback
- Backpressure handling prevents memory issues

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         User Code                            │
│  (Application using the Agent)                               │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ calls generate() or stream()
                     │
┌────────────────────▼────────────────────────────────────────┐
│                    Agent Interface                           │
│  - version: 'agent-v1'                                       │
│  - id: string | undefined                                    │
│  - tools: TOOLS                                              │
│  - generate(options): Promise<GenerateTextResult>            │
│  - stream(options): Promise<StreamTextResult>                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ implemented by
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  ToolLoopAgent                               │
│  - settings: ToolLoopAgentSettings                           │
│  - prepareCall(): prepares LLM call                          │
│  - generate(): runs tool loop (non-streaming)                │
│  - stream(): runs tool loop (streaming)                      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ delegates to
                     │
┌────────────────────▼────────────────────────────────────────┐
│            generateText / streamText                         │
│  (Core text generation functions)                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ calls
                     │
┌────────────────────▼────────────────────────────────────────┐
│                 Language Model                               │
│  (OpenAI, Anthropic, etc.)                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ returns
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Tool Calls & Results                            │
│  - Tool execution                                            │
│  - Result aggregation                                        │
│  - Loop continuation logic                                   │
└─────────────────────────────────────────────────────────────┘

                  UI Integration Layer
┌─────────────────────────────────────────────────────────────┐
│  createAgentUIStream()                                       │
│  createAgentUIStreamResponse()                               │
│  pipeAgentUIStreamToResponse()                               │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Agent Interface

**Purpose**: Defines the contract for all agents

**Key Features**:
- Version tracking for backwards compatibility
- Dual API (generate/stream) for flexibility
- Generic types for tools, options, and output

**Design Decisions**:
- `PromiseLike` instead of `Promise` for broader compatibility
- Separate `prompt` and `messages` parameters (mutually exclusive)
- Read-only properties to prevent accidental mutation

### 2. ToolLoopAgent

**Purpose**: Implements the tool loop pattern

**Key Features**:
- Automatic tool execution
- Configurable stop conditions
- Step-by-step callbacks
- Dynamic call preparation

**Design Decisions**:
- Default stop condition of 20 steps prevents infinite loops
- `prepareCall` hook allows dynamic configuration
- Delegates to `generateText`/`streamText` for actual LLM calls

**Tool Loop Algorithm**:

```
1. Prepare initial call with prompt/messages
2. Call LLM with current context
3. If response contains tool calls:
   a. Execute tools (if they have execute functions)
   b. Add tool results to context
   c. Check stop conditions
   d. If not stopped, go to step 2
4. Return final result
```

### 3. UI Integration Layer

**Purpose**: Bridge between agents and UI frameworks

**Components**:
- `createAgentUIStream`: Creates a stream of UI messages
- `createAgentUIStreamResponse`: Returns a Response object
- `pipeAgentUIStreamToResponse`: Pipes to Node.js ServerResponse

**Design Decisions**:
- Message validation before processing
- Conversion between UI messages and model messages
- Support for both Web API and Node.js APIs

### 4. Type Utilities

**Purpose**: Provide type inference helpers

**Components**:
- `InferAgentTools`: Extract tool types from agent
- `InferAgentUIMessage`: Extract UI message types from agent

**Design Decisions**:
- Use conditional types for inference
- Maintain type safety across transformations
- Enable IDE autocomplete and type checking

## Data Flow

### Generate Flow (Non-Streaming)

```
User Code
  │
  ├─> agent.generate({ prompt: "..." })
  │
  └─> ToolLoopAgent.generate()
        │
        ├─> prepareCall() - Prepare settings
        │
        └─> generateText() - Core generation
              │
              ├─> Call LLM
              │
              ├─> Execute tools (if needed)
              │
              ├─> Loop until stop condition
              │
              └─> Return GenerateTextResult
                    │
                    ├─> text: string
                    ├─> toolCalls: ToolCall[]
                    ├─> toolResults: ToolResult[]
                    ├─> steps: StepResult[]
                    └─> usage: LanguageModelUsage
```

### Stream Flow (Streaming)

```
User Code
  │
  ├─> agent.stream({ prompt: "..." })
  │
  └─> ToolLoopAgent.stream()
        │
        ├─> prepareCall() - Prepare settings
        │
        └─> streamText() - Core streaming
              │
              ├─> Call LLM (streaming)
              │     │
              │     └─> Emit text chunks
              │
              ├─> Execute tools (if needed)
              │     │
              │     └─> Emit tool call/result chunks
              │
              ├─> Loop until stop condition
              │
              └─> Return StreamTextResult
                    │
                    ├─> textStream: AsyncIterable<string>
                    ├─> fullStream: AsyncIterable<Delta>
                    ├─> toUIMessageStream()
                    └─> pipeTextStreamToResponse()
```

### UI Stream Flow

```
User Code
  │
  ├─> createAgentUIStream({ agent, messages })
  │
  └─> Validate UI messages
        │
        ├─> Convert to model messages
        │
        └─> agent.stream({ prompt: modelMessages })
              │
              └─> result.toUIMessageStream()
                    │
                    └─> AsyncIterableStream<UIMessageChunk>
                          │
                          ├─> { type: 'text-delta', ... }
                          ├─> { type: 'tool-call', ... }
                          ├─> { type: 'tool-result', ... }
                          └─> { type: 'finish', ... }
```

## Extension Points

The agent module provides several extension points for customization:

### 1. Custom Agent Implementation

Implement the `Agent` interface to create custom agent behaviors:

```typescript
class CustomAgent implements Agent<never, {}, never> {
  readonly version = 'agent-v1';
  readonly id = 'custom-agent';
  readonly tools = {};

  async generate(options: AgentCallParameters<never>) {
    // Custom generation logic
  }

  async stream(options: AgentCallParameters<never>) {
    // Custom streaming logic
  }
}
```

### 2. Callbacks

Use callbacks to extend agent behavior:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  
  // Called after each step
  onStepFinish: (stepResult) => {
    console.log('Step completed:', stepResult);
  },
  
  // Called when all steps are done
  onFinish: (result) => {
    console.log('Agent finished:', result);
  },
});
```

### 3. Dynamic Call Preparation

Use `prepareCall` to dynamically configure each agent call:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  
  prepareCall: async (options) => {
    // Fetch user preferences
    const prefs = await getUserPreferences(options.options.userId);
    
    // Return modified settings
    return {
      ...options,
      temperature: prefs.creativity,
      instructions: `Respond in ${prefs.language}`,
    };
  },
});
```

### 4. Step Preparation

Use `prepareStep` to customize settings for each step:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  
  prepareStep: ({ step, messages }) => {
    // Use different models for different steps
    if (step > 5) {
      return { model: openai('gpt-3.5-turbo') };
    }
    return {};
  },
});
```

### 5. Custom Stop Conditions

Implement custom stop conditions:

```typescript
import { StopCondition } from 'ai';

const customStopCondition: StopCondition = ({ text, toolCalls }) => {
  // Stop if the response contains a specific phrase
  return text.includes('DONE');
};

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  stopWhen: customStopCondition,
});
```

## Performance Considerations

### 1. Token Usage

**Challenge**: Tool loops can consume many tokens across multiple steps.

**Solutions**:
- Set appropriate `maxOutputTokens` limits
- Use `stopWhen` conditions to prevent excessive steps
- Monitor usage with `onStepFinish` callback
- Consider using cheaper models for intermediate steps

### 2. Streaming Backpressure

**Challenge**: Fast LLM responses can overwhelm slow consumers.

**Solutions**:
- Use async iterables with proper backpressure handling
- The SDK automatically handles backpressure in streams
- Consumers should process chunks as quickly as possible

### 3. Tool Execution Time

**Challenge**: Slow tool execution blocks the agent loop.

**Solutions**:
- Implement timeouts in tool execute functions
- Use parallel tool execution when possible
- Consider caching tool results
- Monitor tool execution time in `onStepFinish`

### 4. Memory Usage

**Challenge**: Long conversations with many steps can consume memory.

**Solutions**:
- Limit conversation history length
- Use streaming to process results incrementally
- Clear old messages when not needed
- Monitor memory usage in production

### 5. Type Inference Performance

**Challenge**: Complex generic types can slow down TypeScript compilation.

**Solutions**:
- The SDK uses efficient type inference patterns
- Avoid deeply nested generic types in user code
- Use type aliases to simplify complex types
- Consider using `NoInfer` to prevent excessive inference

## Error Handling

### 1. Tool Execution Errors

Tools should handle errors gracefully:

```typescript
tools: {
  fetchData: {
    execute: async ({ url }) => {
      try {
        const response = await fetch(url);
        return await response.json();
      } catch (error) {
        return { error: 'Failed to fetch data' };
      }
    },
  },
}
```

### 2. LLM Errors

The agent automatically handles LLM errors:
- Network errors are propagated to the caller
- Invalid tool calls can be repaired with `experimental_repairToolCall`
- Malformed responses are caught and reported

### 3. Validation Errors

UI message validation catches common errors:
- Invalid message formats
- Missing required fields
- Type mismatches

## Testing Strategies

### 1. Unit Testing

Test individual components:

```typescript
import { ToolLoopAgent } from 'ai';
import { createMockLanguageModel } from 'ai/test';

test('agent executes tools', async () => {
  const agent = new ToolLoopAgent({
    model: createMockLanguageModel({
      doGenerate: async () => ({
        text: 'Result',
        toolCalls: [{ name: 'getTool', args: {} }],
      }),
    }),
    tools: {
      getTool: {
        execute: async () => ({ data: 'test' }),
      },
    },
  });

  const result = await agent.generate({ prompt: 'test' });
  expect(result.toolResults).toHaveLength(1);
});
```

### 2. Integration Testing

Test with real LLMs in a controlled environment:

```typescript
test('agent handles weather queries', async () => {
  const agent = new ToolLoopAgent({
    model: openai('gpt-4'),
    tools: { getWeather: { ... } },
  });

  const result = await agent.generate({
    prompt: 'What is the weather in SF?',
  });

  expect(result.toolCalls).toContainEqual(
    expect.objectContaining({ name: 'getWeather' })
  );
});
```

### 3. Streaming Testing

Test streaming behavior:

```typescript
test('agent streams responses', async () => {
  const agent = new ToolLoopAgent({ ... });
  const result = await agent.stream({ prompt: 'test' });

  const chunks: string[] = [];
  for await (const chunk of result.textStream) {
    chunks.push(chunk);
  }

  expect(chunks.length).toBeGreaterThan(0);
});
```

## Future Considerations

### Potential Enhancements

1. **Multi-Agent Collaboration**: Support for multiple agents working together
2. **Agent Memory**: Built-in support for long-term memory
3. **Agent Planning**: Explicit planning phase before execution
4. **Agent Reflection**: Self-evaluation and improvement
5. **Agent Orchestration**: Higher-level coordination patterns

### Backwards Compatibility

The `version` field in the Agent interface enables:
- Future interface evolution
- Runtime version checking
- Gradual migration paths
- Deprecation warnings

## Conclusion

The Agent module architecture prioritizes:
- **Flexibility**: Easy to extend and customize
- **Type Safety**: Full TypeScript support
- **Performance**: Streaming-first design
- **Developer Experience**: Clear APIs and good defaults

This architecture enables building sophisticated AI agents while maintaining simplicity for common use cases.
