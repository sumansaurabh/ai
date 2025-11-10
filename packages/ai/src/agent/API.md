# Agent API Reference

Complete API reference for the AI SDK agent system.

## Table of Contents

- [Core Types](#core-types)
- [Classes](#classes)
- [Functions](#functions)
- [Type Utilities](#type-utilities)
- [Callbacks](#callbacks)
- [Stop Conditions](#stop-conditions)

## Core Types

### Agent

```typescript
interface Agent<CALL_OPTIONS = never, TOOLS extends ToolSet = {}, OUTPUT extends Output = never>
```

The core agent interface that all agents implement.

**Type Parameters:**
- `CALL_OPTIONS` - Custom options type for agent calls (use `never` if not needed)
- `TOOLS` - The set of tools available to the agent
- `OUTPUT` - The output schema type for structured outputs (use `never` if not needed)

**Properties:**
- `version: 'agent-v1'` - The agent interface version
- `id: string | undefined` - Unique identifier for the agent
- `tools: TOOLS` - The tools available to the agent

**Methods:**
- `generate(options: AgentCallParameters<CALL_OPTIONS>): Promise<GenerateTextResult<TOOLS, OUTPUT>>`
  - Generates a complete response (non-streaming)
  - Returns the full result including all steps and tool calls
  
- `stream(options: AgentCallParameters<CALL_OPTIONS>): Promise<StreamTextResult<TOOLS, OUTPUT>>`
  - Streams the response as it's generated
  - Returns async iterables for progressive consumption

### AgentCallParameters

```typescript
type AgentCallParameters<CALL_OPTIONS> = 
  ([CALL_OPTIONS] extends [never] ? { options?: never } : { options: CALL_OPTIONS }) &
  ({ prompt: string | Array<ModelMessage>; messages?: never } |
   { messages: Array<ModelMessage>; prompt?: never })
```

Parameters for calling an agent's `generate()` or `stream()` methods.

**Properties:**
- `prompt?: string | Array<ModelMessage>` - A text prompt or array of messages (mutually exclusive with `messages`)
- `messages?: Array<ModelMessage>` - An array of messages (mutually exclusive with `prompt`)
- `options?: CALL_OPTIONS` - Custom call options (required if `CALL_OPTIONS` is not `never`)

**Examples:**

```typescript
// With prompt
await agent.generate({ prompt: 'Hello' });

// With messages
await agent.generate({
  messages: [
    { role: 'user', content: 'Hello' }
  ]
});

// With custom options
await agent.generate({
  prompt: 'Hello',
  options: { userTier: 'premium' }
});
```

### ToolLoopAgentSettings

```typescript
type ToolLoopAgentSettings<CALL_OPTIONS = never, TOOLS extends ToolSet = {}, OUTPUT extends Output = never>
```

Configuration options for a ToolLoopAgent.

**Required Properties:**
- `model: LanguageModel` - The language model to use

**Optional Properties:**

**Basic Configuration:**
- `id?: string` - Unique identifier for the agent
- `instructions?: string` - System instructions defining agent behavior
- `tools?: TOOLS` - Tools available to the agent
- `toolChoice?: ToolChoice<TOOLS>` - Tool selection strategy
- `output?: OUTPUT` - Schema for structured output

**Model Parameters (from CallSettings):**
- `temperature?: number` - Sampling temperature (0-2)
- `maxOutputTokens?: number` - Maximum tokens to generate
- `topP?: number` - Nucleus sampling parameter
- `topK?: number` - Top-k sampling parameter
- `presencePenalty?: number` - Presence penalty (-2 to 2)
- `frequencyPenalty?: number` - Frequency penalty (-2 to 2)
- `stopSequences?: string[]` - Sequences that stop generation
- `seed?: number` - Random seed for reproducibility

**Control Flow:**
- `stopWhen?: StopCondition<TOOLS> | Array<StopCondition<TOOLS>>` - Conditions for stopping execution
- `activeTools?: Array<keyof TOOLS>` - Limit which tools are available
- `prepareStep?: PrepareStepFunction<TOOLS>` - Customize settings per step
- `prepareCall?: (options) => PreparedSettings` - Customize settings per call

**Callbacks:**
- `onStepFinish?: ToolLoopAgentOnStepFinishCallback<TOOLS>` - Called after each step
- `onFinish?: ToolLoopAgentOnFinishCallback<TOOLS>` - Called when complete

**Advanced:**
- `experimental_context?: unknown` - Shared context for tool execution
- `experimental_telemetry?: TelemetrySettings` - Telemetry configuration
- `experimental_repairToolCall?: ToolCallRepairFunction<TOOLS>` - Repair malformed tool calls
- `providerOptions?: ProviderOptions` - Provider-specific options
- `callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>` - Schema for validating call options

## Classes

### ToolLoopAgent

```typescript
class ToolLoopAgent<CALL_OPTIONS = never, TOOLS extends ToolSet = {}, OUTPUT extends Output = never>
  implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
```

Standard implementation of the Agent interface using a tool loop pattern.

**Constructor:**

```typescript
constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>)
```

**Properties:**
- `version: 'agent-v1'` - Interface version
- `id: string | undefined` - Agent identifier
- `tools: TOOLS` - Available tools

**Methods:**

#### generate()

```typescript
async generate(
  options: AgentCallParameters<CALL_OPTIONS>
): Promise<GenerateTextResult<TOOLS, OUTPUT>>
```

Generates a complete response (non-streaming).

**Parameters:**
- `options` - Call parameters including prompt/messages and optional custom options

**Returns:**
- `Promise<GenerateTextResult<TOOLS, OUTPUT>>` - Complete generation result

**Example:**

```typescript
const result = await agent.generate({
  prompt: 'What is 2 + 2?'
});

console.log(result.text); // "4"
console.log(result.steps); // Array of all steps
console.log(result.toolCalls); // All tool calls made
console.log(result.usage); // Token usage
```

#### stream()

```typescript
async stream(
  options: AgentCallParameters<CALL_OPTIONS>
): Promise<StreamTextResult<TOOLS, OUTPUT>>
```

Streams the response as it's generated.

**Parameters:**
- `options` - Call parameters including prompt/messages and optional custom options

**Returns:**
- `Promise<StreamTextResult<TOOLS, OUTPUT>>` - Streaming result with async iterables

**Example:**

```typescript
const result = await agent.stream({
  prompt: 'Write a story'
});

// Stream text
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}

// Or stream all events
for await (const event of result.fullStream) {
  console.log(event.type, event);
}
```

## Functions

### createAgentUIStream()

```typescript
async function createAgentUIStream<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown
>(params: {
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
}): Promise<AsyncIterableStream<UIMessageChunk>>
```

Creates a UI message stream from an agent.

**Parameters:**
- `agent` - The agent to run
- `messages` - Input UI messages
- `options` - Optional custom call options

**Returns:**
- `Promise<AsyncIterableStream<UIMessageChunk>>` - Async iterable stream of UI message chunks

**Example:**

```typescript
const stream = await createAgentUIStream({
  agent: myAgent,
  messages: [
    { role: 'user', content: 'Hello' }
  ]
});

for await (const chunk of stream) {
  console.log(chunk);
}
```

### createAgentUIStreamResponse()

```typescript
async function createAgentUIStreamResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown
>(params: {
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  headers?: Record<string, string>;
  status?: number;
  statusText?: string;
}): Promise<Response>
```

Creates an HTTP Response with a UI message stream (for Web APIs).

**Parameters:**
- `agent` - The agent to run
- `messages` - Input UI messages
- `options` - Optional custom call options
- `headers` - Optional HTTP headers
- `status` - Optional HTTP status code (default: 200)
- `statusText` - Optional HTTP status text

**Returns:**
- `Promise<Response>` - HTTP Response with streaming body

**Example:**

```typescript
// Next.js App Router
export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent: myAgent,
    messages,
    headers: { 'X-Custom': 'value' }
  });
}
```

### pipeAgentUIStreamToResponse()

```typescript
async function pipeAgentUIStreamToResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown
>(params: {
  response: ServerResponse;
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  headers?: Record<string, string>;
  status?: number;
  statusText?: string;
}): Promise<void>
```

Pipes a UI message stream to a Node.js ServerResponse.

**Parameters:**
- `response` - Node.js ServerResponse object
- `agent` - The agent to run
- `messages` - Input UI messages
- `options` - Optional custom call options
- `headers` - Optional HTTP headers
- `status` - Optional HTTP status code
- `statusText` - Optional HTTP status text

**Returns:**
- `Promise<void>` - Resolves when stream is set up

**Example:**

```typescript
// Express.js
app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  
  await pipeAgentUIStreamToResponse({
    response: res,
    agent: myAgent,
    messages
  });
});
```

## Type Utilities

### InferAgentTools

```typescript
type InferAgentTools<AGENT> = AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never
```

Extracts the tools type from an agent.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    calculator: { ... },
    weather: { ... }
  }
});

type MyTools = InferAgentTools<typeof agent>;
// Type: { calculator: ..., weather: ... }
```

### InferAgentUIMessage

```typescript
type InferAgentUIMessage<AGENT> = UIMessage<never, never, InferUITools<InferAgentTools<AGENT>>>
```

Extracts the properly typed UI message type from an agent.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... }
});

type Message = InferAgentUIMessage<typeof agent>;

const messages: Message[] = [
  { role: 'user', content: 'Hello' },
  {
    role: 'assistant',
    content: '',
    toolInvocations: [...]
  }
];
```

## Callbacks

### ToolLoopAgentOnStepFinishCallback

```typescript
type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = 
  (stepResult: StepResult<TOOLS>) => Promise<void> | void
```

Callback invoked after each step in the agent loop.

**Parameters:**
- `stepResult: StepResult<TOOLS>` - The result of the completed step

**StepResult Properties:**
- `stepNumber: number` - The step number (1-indexed)
- `text: string` - Generated text in this step
- `toolCalls: ToolCall[]` - Tool calls made in this step
- `toolResults: ToolResult[]` - Tool results from this step
- `usage: LanguageModelUsage` - Token usage for this step
- `finishReason: FinishReason` - Why the step finished
- `warnings: Warning[]` - Any warnings from this step

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  onStepFinish: async (step) => {
    console.log(`Step ${step.stepNumber}:`);
    console.log(`  Text: ${step.text}`);
    console.log(`  Tools: ${step.toolCalls.length}`);
    console.log(`  Tokens: ${step.usage.totalTokens}`);
  }
});
```

### ToolLoopAgentOnFinishCallback

```typescript
type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = 
  (event: StepResult<TOOLS> & {
    steps: StepResult<TOOLS>[];
    totalUsage: LanguageModelUsage;
  }) => Promise<void> | void
```

Callback invoked when the agent completes all steps.

**Parameters:**
- `event` - Final result containing:
  - All properties from the last step
  - `steps: StepResult<TOOLS>[]` - Array of all step results
  - `totalUsage: LanguageModelUsage` - Aggregated token usage

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  onFinish: async (result) => {
    console.log(`Completed in ${result.steps.length} steps`);
    console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
    console.log(`Final text: ${result.text}`);
    
    // Calculate cost
    const cost = calculateCost(result.totalUsage);
    await billing.recordUsage(cost);
  }
});
```

## Stop Conditions

### StopCondition

```typescript
type StopCondition<TOOLS extends ToolSet = {}> = 
  (result: StepResult<TOOLS>) => boolean | Promise<boolean>
```

A function that determines whether the agent should stop execution.

**Parameters:**
- `result: StepResult<TOOLS>` - The current step result

**Returns:**
- `boolean | Promise<boolean>` - `true` to stop, `false` to continue

### Built-in Stop Conditions

#### stepCountIs()

```typescript
function stepCountIs(maxSteps: number): StopCondition<any>
```

Stops after a specific number of steps.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: stepCountIs(10) // Stop after 10 steps
});
```

#### noToolCallsIn()

```typescript
function noToolCallsIn(stepCount: number): StopCondition<any>
```

Stops if no tool calls were made in the last N steps.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: noToolCallsIn(2) // Stop if no tools called in last 2 steps
});
```

### Custom Stop Conditions

**Example: Token Limit**

```typescript
function tokenLimitReached(maxTokens: number): StopCondition<any> {
  let totalTokens = 0;
  return (result) => {
    totalTokens += result.usage.totalTokens;
    return totalTokens >= maxTokens;
  };
}

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: tokenLimitReached(5000)
});
```

**Example: Keyword Detection**

```typescript
function containsKeyword(keyword: string): StopCondition<any> {
  return (result) => {
    return result.text.toLowerCase().includes(keyword.toLowerCase());
  };
}

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: containsKeyword('DONE')
});
```

**Example: Multiple Conditions**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: [
    stepCountIs(20),           // Hard limit
    noToolCallsIn(3),          // No recent tool calls
    tokenLimitReached(10000),  // Token budget
    containsKeyword('COMPLETE') // Completion signal
  ]
  // Stops when ANY condition is met
});
```

## Result Types

### GenerateTextResult

```typescript
interface GenerateTextResult<TOOLS extends ToolSet = {}, OUTPUT extends Output = never>
```

Result from `agent.generate()`.

**Properties:**
- `text: string` - The final generated text
- `toolCalls: ToolCall[]` - All tool calls made
- `toolResults: ToolResult[]` - All tool results
- `steps: StepResult<TOOLS>[]` - All step results
- `usage: LanguageModelUsage` - Token usage for final step
- `totalUsage: LanguageModelUsage` - Total token usage across all steps
- `finishReason: FinishReason` - Why generation finished
- `warnings: Warning[]` - Any warnings
- `output?: OUTPUT` - Structured output (if schema provided)

### StreamTextResult

```typescript
interface StreamTextResult<TOOLS extends ToolSet = {}, OUTPUT extends Output = never>
```

Result from `agent.stream()`.

**Properties:**
- `textStream: AsyncIterable<string>` - Stream of text deltas
- `fullStream: AsyncIterable<StreamEvent>` - Stream of all events
- `toUIMessageStream(): AsyncIterableStream<UIMessageChunk>` - Convert to UI message stream

**Methods:**
- `toUIMessageStream(options?)` - Convert to UI-friendly message stream

**Example:**

```typescript
const result = await agent.stream({ prompt: 'Hello' });

// Text only
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}

// All events
for await (const event of result.fullStream) {
  switch (event.type) {
    case 'text-delta':
      console.log('Text:', event.textDelta);
      break;
    case 'tool-call':
      console.log('Tool:', event.toolName);
      break;
    case 'step-finish':
      console.log('Step done:', event.stepNumber);
      break;
  }
}
```

## Constants

### Agent Version

```typescript
const AGENT_VERSION = 'agent-v1';
```

The current agent interface version. Used for backwards compatibility.

## Deprecated Exports

The following exports are deprecated but still available for backwards compatibility:

- `Experimental_Agent` → Use `ToolLoopAgent`
- `Experimental_AgentSettings` → Use `ToolLoopAgentSettings`
- `Experimental_InferAgentUIMessage` → Use `InferAgentUIMessage`

## See Also

- [README.md](./README.md) - Main documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture
- [EXAMPLES.md](./EXAMPLES.md) - Comprehensive examples
