# Agent Module Architecture

This document describes the internal architecture and design decisions of the Agent module in the Vercel AI SDK.

## Table of Contents

- [Overview](#overview)
- [Module Structure](#module-structure)
- [Core Components](#core-components)
- [Data Flow](#data-flow)
- [Design Patterns](#design-patterns)
- [Extension Points](#extension-points)

## Overview

The Agent module is designed to provide a flexible, extensible framework for building AI agents that can:

1. Execute multi-step reasoning with tool calls
2. Stream responses in real-time
3. Integrate seamlessly with UI frameworks
4. Support custom stop conditions and callbacks
5. Handle structured outputs

## Module Structure

```
agent/
├── agent.ts                                    # Core Agent interface
├── tool-loop-agent.ts                          # Main ToolLoopAgent implementation
├── tool-loop-agent-settings.ts                 # Configuration types
├── tool-loop-agent-on-finish-callback.ts       # Finish callback type
├── tool-loop-agent-on-step-finish-callback.ts  # Step callback type
├── create-agent-ui-stream.ts                   # UI stream creation
├── create-agent-ui-stream-response.ts          # Response wrapper
├── pipe-agent-ui-stream-to-response.ts         # Node.js integration
├── infer-agent-tools.ts                        # Type utility for tools
├── infer-agent-ui-message.ts                   # Type utility for messages
└── index.ts                                    # Public exports
```

## Core Components

### 1. Agent Interface (`agent.ts`)

The `Agent` interface is the foundation of the module. It defines a contract that all agents must implement.

**Key Design Decisions:**

- **Version Field**: The `version: 'agent-v1'` field enables backward compatibility as the interface evolves
- **Dual Methods**: Both `generate()` and `stream()` methods support different use cases
- **Generic Types**: Three generic parameters provide type safety:
  - `CALL_OPTIONS`: Custom options for each agent call
  - `TOOLS`: The tool set available to the agent
  - `OUTPUT`: The structured output schema

**Type Safety:**

```typescript
export interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  
  generate(options: AgentCallParameters<CALL_OPTIONS>): 
    PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;
    
  stream(options: AgentCallParameters<CALL_OPTIONS>): 
    PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
```

### 2. ToolLoopAgent (`tool-loop-agent.ts`)

The `ToolLoopAgent` is the primary implementation of the `Agent` interface.

**Architecture:**

```
┌─────────────────────────────────────────────────────────────┐
│                      ToolLoopAgent                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐                                          │
│  │   Settings   │ ◄─── Stored configuration                │
│  └──────────────┘                                          │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────┐                                          │
│  │ prepareCall  │ ◄─── Transforms settings + options       │
│  └──────────────┘                                          │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────┐      ┌──────────────┐                   │
│  │  generate()  │ ───► │ generateText │                   │
│  └──────────────┘      └──────────────┘                   │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────┐      ┌──────────────┐                   │
│  │   stream()   │ ───► │  streamText  │                   │
│  └──────────────┘      └──────────────┘                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Key Methods:**

1. **`prepareCall()`**: Internal method that:
   - Merges settings with call options
   - Applies default stop condition (`stepCountIs(20)`)
   - Calls optional `prepareCall` hook for customization
   - Transforms instructions to system prompt

2. **`generate()`**: Delegates to `generateText()` with prepared parameters

3. **`stream()`**: Delegates to `streamText()` with prepared parameters

**Design Rationale:**

- **Composition over Inheritance**: Uses `generateText` and `streamText` internally rather than reimplementing
- **Lazy Preparation**: Call preparation happens at invocation time, allowing dynamic configuration
- **Immutable Settings**: Settings are stored and never mutated

### 3. Settings System (`tool-loop-agent-settings.ts`)

The settings system provides extensive configuration options.

**Settings Categories:**

```typescript
type ToolLoopAgentSettings = 
  // Identity
  & { id?: string }
  
  // Core Configuration
  & { model: LanguageModel }
  & { instructions?: string }
  & { tools?: TOOLS }
  & { toolChoice?: ToolChoice<TOOLS> }
  
  // Control Flow
  & { stopWhen?: StopCondition | StopCondition[] }
  & { activeTools?: Array<keyof TOOLS> }
  
  // Output
  & { output?: OUTPUT }
  
  // Hooks
  & { prepareStep?: PrepareStepFunction }
  & { prepareCall?: PrepareCallFunction }
  & { onStepFinish?: ToolLoopAgentOnStepFinishCallback }
  & { onFinish?: ToolLoopAgentOnFinishCallback }
  
  // Model Parameters
  & CallSettings
  
  // Advanced
  & { experimental_telemetry?: TelemetrySettings }
  & { experimental_repairToolCall?: ToolCallRepairFunction }
  & { experimental_context?: unknown }
  & { providerOptions?: ProviderOptions }
  & { callOptionsSchema?: FlexibleSchema<CALL_OPTIONS> }
```

**Design Patterns:**

- **Flat Structure**: All settings at one level for easy access
- **Optional Everything**: Only `model` is required
- **Type Safety**: Generic parameters ensure type checking
- **Extensibility**: `experimental_*` prefix for unstable features

### 4. Callback System

Two callback types provide observability:

**`onStepFinish`**: Called after each LLM invocation

```typescript
type ToolLoopAgentOnStepFinishCallback<TOOLS> = (
  stepResult: StepResult<TOOLS>
) => Promise<void> | void;
```

**`onFinish`**: Called when the agent completes

```typescript
type ToolLoopAgentOnFinishCallback<TOOLS> = (
  event: StepResult<TOOLS> & {
    readonly steps: StepResult<TOOLS>[];
    readonly totalUsage: LanguageModelUsage;
  }
) => PromiseLike<void> | void;
```

**Design Rationale:**

- **Async Support**: Both sync and async callbacks supported
- **Rich Context**: Callbacks receive full step information
- **Aggregated Data**: `onFinish` includes all steps and total usage

### 5. UI Stream Integration

Three functions provide UI framework integration:

**`createAgentUIStream()`**: Core streaming function

```
┌──────────────┐
│   Messages   │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ validateUIMessages│
└──────┬───────────┘
       │
       ▼
┌──────────────────────┐
│ convertToModelMessages│
└──────┬───────────────┘
       │
       ▼
┌──────────────┐
│ agent.stream │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ toUIMessageStream    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ AsyncIterableStream  │
└──────────────────────┘
```

**`createAgentUIStreamResponse()`**: Wraps stream in Response object

**`pipeAgentUIStreamToResponse()`**: Node.js ServerResponse integration

## Data Flow

### Generate Flow

```
User Input
    │
    ▼
┌─────────────────────┐
│ agent.generate()    │
│  - prompt/messages  │
│  - options          │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ prepareCall()       │
│  - merge settings   │
│  - apply defaults   │
│  - call hook        │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ generateText()      │
│  - LLM call         │
│  - tool execution   │
│  - loop until done  │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ GenerateTextResult  │
│  - text             │
│  - toolCalls        │
│  - toolResults      │
│  - steps            │
│  - usage            │
└─────────────────────┘
```

### Stream Flow

```
User Input
    │
    ▼
┌─────────────────────┐
│ agent.stream()      │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ prepareCall()       │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ streamText()        │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ StreamTextResult    │
│  - textStream       │
│  - fullStream       │
│  - toUIMessageStream│
└─────────────────────┘
```

### UI Stream Flow

```
UI Messages
    │
    ▼
┌─────────────────────┐
│ validateUIMessages  │
│  - check structure  │
│  - validate tools   │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────────┐
│ convertToModelMessages  │
│  - transform format     │
│  - preserve metadata    │
└─────────┬───────────────┘
          │
          ▼
┌─────────────────────┐
│ agent.stream()      │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ toUIMessageStream() │
│  - chunk messages   │
│  - preserve types   │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ UI Framework        │
│  - React            │
│  - Vue              │
│  - Svelte           │
└─────────────────────┘
```

## Design Patterns

### 1. Interface Segregation

The module separates concerns into focused interfaces:

- `Agent`: Core agent contract
- `ToolLoopAgentSettings`: Configuration
- Callbacks: Observability hooks
- Type utilities: Type inference

### 2. Dependency Injection

The `ToolLoopAgent` receives all dependencies through its constructor:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),  // Injected model
  tools: myTools,          // Injected tools
  // ... other dependencies
});
```

### 3. Strategy Pattern

Multiple strategies can be configured:

- **Tool Choice Strategy**: `toolChoice` parameter
- **Stop Conditions**: `stopWhen` parameter
- **Step Preparation**: `prepareStep` function

### 4. Template Method

The `prepareCall()` method follows the template method pattern:

```typescript
async prepareCall(options) {
  // 1. Merge base settings
  const baseCallArgs = { ...this.settings, ...options };
  
  // 2. Apply defaults
  baseCallArgs.stopWhen ??= stepCountIs(20);
  
  // 3. Call hook (extension point)
  const prepared = await this.settings.prepareCall?.(baseCallArgs) 
    ?? baseCallArgs;
  
  // 4. Transform and return
  return transformToPrompt(prepared);
}
```

### 5. Adapter Pattern

UI stream functions adapt agent output to different formats:

- `createAgentUIStream`: Adapts to AsyncIterableStream
- `createAgentUIStreamResponse`: Adapts to Response
- `pipeAgentUIStreamToResponse`: Adapts to ServerResponse

### 6. Type-Level Programming

Extensive use of TypeScript's type system:

```typescript
// Conditional types
type AgentCallParameters<CALL_OPTIONS> = 
  [CALL_OPTIONS] extends [never]
    ? { options?: never }
    : { options: CALL_OPTIONS };

// Type inference
type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;

// Mapped types
type InferUITools<TOOLS> = {
  [K in keyof TOOLS]: /* ... */
};
```

## Extension Points

### 1. Custom Agent Implementation

Implement the `Agent` interface:

```typescript
class MyCustomAgent implements Agent<MyOptions, MyTools, MyOutput> {
  readonly version = 'agent-v1';
  readonly id = 'my-agent';
  readonly tools = myTools;
  
  async generate(options) {
    // Custom implementation
  }
  
  async stream(options) {
    // Custom implementation
  }
}
```

### 2. Custom Stop Conditions

Create custom stop conditions:

```typescript
import { StopCondition } from 'ai';

const customStopCondition: StopCondition = (result) => {
  // Return true to stop
  return result.text.includes('DONE');
};
```

### 3. Custom Tool Call Repair

Implement tool call repair logic:

```typescript
const repairToolCall: ToolCallRepairFunction = async ({
  toolCall,
  tools,
  error,
}) => {
  // Attempt to repair the tool call
  return repairedToolCall;
};
```

### 4. Custom Telemetry

Integrate with telemetry systems:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  experimental_telemetry: {
    isEnabled: true,
    functionId: 'my-agent',
    metadata: {
      environment: 'production',
    },
  },
});
```

### 5. Dynamic Configuration

Use `prepareCall` for dynamic configuration:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: allTools,
  prepareCall: async (options) => {
    // Fetch user preferences
    const prefs = await getUserPreferences(options.options.userId);
    
    // Customize based on preferences
    return {
      ...options,
      instructions: buildInstructions(prefs),
      activeTools: selectTools(prefs),
      temperature: prefs.creativity,
    };
  },
});
```

## Performance Considerations

### 1. Lazy Evaluation

- Settings are only processed when `generate()` or `stream()` is called
- `prepareCall()` runs on-demand, not at construction time

### 2. Streaming

- `stream()` method enables real-time response delivery
- Reduces time-to-first-token for better UX

### 3. Tool Limiting

- `activeTools` parameter reduces token usage
- Only relevant tools are sent to the LLM

### 4. Stop Conditions

- Default `stepCountIs(20)` prevents runaway loops
- Custom conditions can optimize for specific use cases

## Testing Strategy

### 1. Unit Tests

Test individual components in isolation:

```typescript
describe('ToolLoopAgent', () => {
  it('should apply default stop condition', async () => {
    const agent = new ToolLoopAgent({ model, tools });
    // Test implementation
  });
});
```

### 2. Integration Tests

Test agent with real models:

```typescript
describe('Agent Integration', () => {
  it('should execute tools in a loop', async () => {
    const result = await agent.generate({
      prompt: 'What is 2 + 2?',
    });
    expect(result.toolCalls).toBeDefined();
  });
});
```

### 3. Type Tests

Test type inference:

```typescript
// tool-loop-agent.test-d.ts
import { expectTypeOf } from 'vitest';

expectTypeOf(agent.tools).toEqualTypeOf<MyTools>();
```

## Future Considerations

### 1. Multi-Agent Systems

Support for agent collaboration:

```typescript
const orchestrator = new OrchestratorAgent({
  agents: [agent1, agent2, agent3],
  strategy: 'parallel',
});
```

### 2. Memory Systems

Built-in memory management:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  memory: new VectorMemory({
    embeddings: openai.embeddings('text-embedding-3-small'),
  }),
});
```

### 3. Planning Capabilities

Advanced planning and reasoning:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  planner: new ReActPlanner(),
});
```

### 4. Tool Discovery

Dynamic tool loading:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  toolRegistry: new ToolRegistry(),
  toolDiscovery: 'automatic',
});
```

## Conclusion

The Agent module is designed with flexibility, type safety, and extensibility in mind. Its architecture supports a wide range of use cases while maintaining a clean, understandable codebase.

Key architectural principles:

1. **Separation of Concerns**: Clear boundaries between components
2. **Type Safety**: Extensive use of TypeScript's type system
3. **Extensibility**: Multiple extension points for customization
4. **Performance**: Lazy evaluation and streaming support
5. **Developer Experience**: Intuitive API with good defaults

For questions or contributions, see the main [CONTRIBUTING.md](../../../../../CONTRIBUTING.md) file.
