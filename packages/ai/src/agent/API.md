# Agent Module API Reference

Complete API reference for the Agent module in the Vercel AI SDK.

## Table of Contents

- [Types](#types)
  - [Agent](#agent)
  - [AgentCallParameters](#agentcallparameters)
  - [ToolLoopAgentSettings](#toolloopagentsettings)
  - [ToolLoopAgentOnStepFinishCallback](#toolloopagentonstepfinishcallback)
  - [ToolLoopAgentOnFinishCallback](#toolloopagetonfinishcallback)
  - [InferAgentTools](#inferagenttools)
  - [InferAgentUIMessage](#inferagentuimessage)
- [Classes](#classes)
  - [ToolLoopAgent](#toolloopagent)
- [Functions](#functions)
  - [createAgentUIStream](#createagentuistream)
  - [createAgentUIStreamResponse](#createagentuistreamresponse)
  - [pipeAgentUIStreamToResponse](#pipeagentuistreamtoresponse)

---

## Types

### Agent

The core interface that all agents must implement.

```typescript
interface Agent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
>
```

#### Type Parameters

- **`CALL_OPTIONS`**: Type of custom options that can be passed to each agent call. Use `never` if no custom options are needed.
- **`TOOLS`**: The set of tools available to the agent. Must extend `ToolSet`.
- **`OUTPUT`**: The structured output schema. Use `never` if no structured output is needed.

#### Properties

##### `version`

```typescript
readonly version: 'agent-v1'
```

The specification version of the agent interface. This enables backward compatibility as the interface evolves.

##### `id`

```typescript
readonly id: string | undefined
```

Optional identifier for the agent. Useful for logging, telemetry, and debugging.

##### `tools`

```typescript
readonly tools: TOOLS
```

The tools that the agent can use. This is a readonly property that returns the tool set.

#### Methods

##### `generate()`

```typescript
generate(
  options: AgentCallParameters<CALL_OPTIONS>
): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>
```

Generates an output from the agent (non-streaming).

**Parameters:**
- `options`: The call parameters including prompt/messages and optional custom options

**Returns:**
- A promise that resolves to `GenerateTextResult<TOOLS, OUTPUT>`

**Example:**

```typescript
const result = await agent.generate({
  prompt: 'What is the weather in Tokyo?',
});

console.log(result.text);
console.log(result.toolCalls);
console.log(result.usage);
```

##### `stream()`

```typescript
stream(
  options: AgentCallParameters<CALL_OPTIONS>
): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>
```

Streams an output from the agent (streaming).

**Parameters:**
- `options`: The call parameters including prompt/messages and optional custom options

**Returns:**
- A promise that resolves to `StreamTextResult<TOOLS, OUTPUT>`

**Example:**

```typescript
const result = await agent.stream({
  prompt: 'Write a story about a robot',
});

for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

---

### AgentCallParameters

Parameters for calling an agent's `generate()` or `stream()` methods.

```typescript
type AgentCallParameters<CALL_OPTIONS> = 
  ([CALL_OPTIONS] extends [never]
    ? { options?: never }
    : { options: CALL_OPTIONS }
  ) & (
    | { prompt: string | Array<ModelMessage>; messages?: never }
    | { messages: Array<ModelMessage>; prompt?: never }
  )
```

#### Properties

##### `prompt`

```typescript
prompt: string | Array<ModelMessage>
```

A prompt for the agent. Can be either:
- A string: Simple text prompt
- An array of `ModelMessage`: Structured conversation history

**Note:** You can use either `prompt` or `messages`, but not both.

**Example:**

```typescript
// String prompt
await agent.generate({
  prompt: 'Hello, how are you?',
});

// Message array
await agent.generate({
  prompt: [
    { role: 'user', content: 'What is AI?' },
    { role: 'assistant', content: 'AI stands for...' },
    { role: 'user', content: 'Tell me more' },
  ],
});
```

##### `messages`

```typescript
messages: Array<ModelMessage>
```

Alternative to `prompt`. A list of messages representing the conversation history.

**Note:** You can use either `prompt` or `messages`, but not both.

##### `options`

```typescript
options?: CALL_OPTIONS
```

Custom options for the agent call. Only available if `CALL_OPTIONS` is not `never`.

**Example:**

```typescript
// Define custom options
type MyOptions = {
  userId: string;
  context: 'work' | 'personal';
};

const agent = new ToolLoopAgent<MyOptions, typeof tools>({
  model: openai('gpt-4'),
  tools,
  callOptionsSchema: z.object({
    userId: z.string(),
    context: z.enum(['work', 'personal']),
  }),
});

// Use custom options
await agent.generate({
  prompt: 'Help me',
  options: {
    userId: '123',
    context: 'work',
  },
});
```

---

### ToolLoopAgentSettings

Configuration options for creating a `ToolLoopAgent`.

```typescript
type ToolLoopAgentSettings<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
>
```

#### Core Settings

##### `model` (required)

```typescript
model: LanguageModel
```

The language model to use for the agent.

**Example:**

```typescript
import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';

// OpenAI
const agent1 = new ToolLoopAgent({
  model: openai('gpt-4-turbo'),
});

// Anthropic
const agent2 = new ToolLoopAgent({
  model: anthropic('claude-3-5-sonnet-20241022'),
});
```

##### `id`

```typescript
id?: string
```

Optional identifier for the agent.

##### `instructions`

```typescript
instructions?: string
```

System instructions for the agent. These are sent as the system message to the LLM.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `
    You are a helpful customer support agent.
    - Always be polite and professional
    - Use tools to look up customer information
    - Escalate complex issues to human agents
  `,
});
```

##### `tools`

```typescript
tools?: TOOLS
```

The tools that the model can call.

**Example:**

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get current weather for a location',
      parameters: z.object({
        location: z.string(),
      }),
      execute: async ({ location }) => {
        // Implementation
        return { temperature: 72, condition: 'sunny' };
      },
    },
    sendEmail: {
      description: 'Send an email',
      parameters: z.object({
        to: z.string().email(),
        subject: z.string(),
        body: z.string(),
      }),
      execute: async ({ to, subject, body }) => {
        // Implementation
        return { sent: true };
      },
    },
  },
});
```

##### `toolChoice`

```typescript
toolChoice?: ToolChoice<TOOLS>
```

The tool choice strategy. Options:
- `'auto'` (default): Model decides whether to use tools
- `'required'`: Model must use at least one tool
- `'none'`: Model cannot use tools
- `{ type: 'tool', toolName: string }`: Model must use specific tool

**Example:**

```typescript
// Auto (default)
const agent1 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  toolChoice: 'auto',
});

// Required
const agent2 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  toolChoice: 'required',
});

// Specific tool
const agent3 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  toolChoice: { type: 'tool', toolName: 'getWeather' },
});
```

#### Control Flow Settings

##### `stopWhen`

```typescript
stopWhen?: StopCondition<TOOLS> | Array<StopCondition<TOOLS>>
```

Condition(s) for stopping the generation. Default: `stepCountIs(20)`.

**Built-in Stop Conditions:**
- `stepCountIs(n)`: Stop after n steps
- `toolCallCountIs(n)`: Stop after n tool calls
- `finishReasonIs(reason)`: Stop on specific finish reason

**Example:**

```typescript
import { stepCountIs, toolCallCountIs } from 'ai';

// Single condition
const agent1 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: stepCountIs(10),
});

// Multiple conditions (any can trigger stop)
const agent2 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: [
    stepCountIs(15),
    toolCallCountIs(10),
  ],
});

// Custom condition
const agent3 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: (result) => {
    return result.text.includes('DONE');
  },
});
```

##### `activeTools`

```typescript
activeTools?: Array<keyof TOOLS>
```

Limits the tools available for the model to call without changing the tool call and result types.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    weather: weatherTool,
    calendar: calendarTool,
    email: emailTool,
  },
  // Only enable weather and calendar
  activeTools: ['weather', 'calendar'],
});
```

#### Output Settings

##### `output`

```typescript
output?: OUTPUT
```

Optional specification for generating structured outputs.

**Example:**

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  output: z.object({
    summary: z.string(),
    sentiment: z.enum(['positive', 'negative', 'neutral']),
    confidence: z.number().min(0).max(1),
  }),
});

const result = await agent.generate({
  prompt: 'Analyze this review: "Great product!"',
});

console.log(result.output);
// { summary: '...', sentiment: 'positive', confidence: 0.95 }
```

#### Callback Settings

##### `onStepFinish`

```typescript
onStepFinish?: ToolLoopAgentOnStepFinishCallback<TOOLS>
```

Callback called when each step (LLM call) is finished, including intermediate steps.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onStepFinish: async (stepResult) => {
    console.log('Step type:', stepResult.stepType);
    console.log('Tool calls:', stepResult.toolCalls?.length);
    console.log('Usage:', stepResult.usage);
    
    // Log to analytics
    await analytics.track('agent_step', {
      stepType: stepResult.stepType,
      toolCallCount: stepResult.toolCalls?.length ?? 0,
    });
  },
});
```

##### `onFinish`

```typescript
onFinish?: ToolLoopAgentOnFinishCallback<TOOLS>
```

Callback called when all steps are finished and the response is complete.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onFinish: async (event) => {
    console.log('Total steps:', event.steps.length);
    console.log('Total tokens:', event.totalUsage.totalTokens);
    console.log('Final text:', event.text);
    
    // Store in database
    await db.agentRuns.create({
      steps: event.steps.length,
      usage: event.totalUsage,
      result: event.text,
    });
  },
});
```

#### Hook Settings

##### `prepareStep`

```typescript
prepareStep?: PrepareStepFunction<TOOLS>
```

Optional function to provide different settings for each step.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  prepareStep: async ({ step, stepType }) => {
    // Increase temperature for creative steps
    if (stepType === 'continue') {
      return { temperature: 0.9 };
    }
    return {};
  },
});
```

##### `prepareCall`

```typescript
prepareCall?: (options: /* ... */) => MaybePromiseLike</* ... */>
```

Function to prepare parameters for the generateText or streamText call. Useful for templates based on call options.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  prepareCall: async (options) => {
    // Fetch user data
    const user = await fetchUser(options.options.userId);
    
    // Customize instructions
    return {
      ...options,
      instructions: `
        User: ${user.name}
        Preferences: ${user.preferences}
        ${options.instructions}
      `,
      temperature: user.preferredTemperature,
    };
  },
});
```

##### `experimental_repairToolCall`

```typescript
experimental_repairToolCall?: ToolCallRepairFunction<TOOLS>
```

Function that attempts to repair a tool call that failed to parse.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  experimental_repairToolCall: async ({ toolCall, tools, error }) => {
    console.log('Repairing tool call:', toolCall.toolName);
    
    // Attempt to fix common issues
    if (error.message.includes('missing required field')) {
      return {
        ...toolCall,
        args: {
          ...toolCall.args,
          // Add default values
        },
      };
    }
    
    return toolCall;
  },
});
```

#### Model Parameter Settings

##### `maxOutputTokens`

```typescript
maxOutputTokens?: number
```

Maximum number of tokens to generate.

##### `temperature`

```typescript
temperature?: number
```

Sampling temperature (0-2). Higher values make output more random.

##### `topP`

```typescript
topP?: number
```

Nucleus sampling parameter (0-1).

##### `topK`

```typescript
topK?: number
```

Top-k sampling parameter.

##### `presencePenalty`

```typescript
presencePenalty?: number
```

Presence penalty (-2 to 2).

##### `frequencyPenalty`

```typescript
frequencyPenalty?: number
```

Frequency penalty (-2 to 2).

##### `stopSequences`

```typescript
stopSequences?: string[]
```

Sequences that will stop generation.

##### `seed`

```typescript
seed?: number
```

Random seed for deterministic generation.

##### `headers`

```typescript
headers?: Record<string, string>
```

Custom headers to send with the request.

#### Advanced Settings

##### `experimental_telemetry`

```typescript
experimental_telemetry?: TelemetrySettings
```

Optional telemetry configuration.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  experimental_telemetry: {
    isEnabled: true,
    functionId: 'customer-support-agent',
    metadata: {
      version: '1.0.0',
      environment: 'production',
    },
  },
});
```

##### `providerOptions`

```typescript
providerOptions?: ProviderOptions
```

Additional provider-specific options passed through to the provider.

##### `experimental_context`

```typescript
experimental_context?: unknown
```

Context passed into tool calls.

**Example:**

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  experimental_context: {
    userId: '123',
    sessionId: 'abc',
  },
});
```

##### `callOptionsSchema`

```typescript
callOptionsSchema?: FlexibleSchema<CALL_OPTIONS>
```

Schema for validating call options.

**Example:**

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  callOptionsSchema: z.object({
    userId: z.string().uuid(),
    priority: z.enum(['low', 'medium', 'high']),
  }),
});
```

---

### ToolLoopAgentOnStepFinishCallback

Callback type for the `onStepFinish` option.

```typescript
type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet = {}> = (
  stepResult: StepResult<TOOLS>
) => Promise<void> | void
```

#### Parameters

- **`stepResult`**: The result of the step, containing:
  - `stepType`: Type of step ('initial' | 'continue' | 'tool-result')
  - `text`: Generated text
  - `toolCalls`: Tool calls made in this step
  - `toolResults`: Results from tool executions
  - `usage`: Token usage for this step
  - `finishReason`: Reason for finishing
  - And more...

#### Example

```typescript
const onStepFinish: ToolLoopAgentOnStepFinishCallback<typeof myTools> = async (step) => {
  console.log(`Step ${step.stepType} completed`);
  
  if (step.toolCalls) {
    for (const call of step.toolCalls) {
      console.log(`Tool called: ${call.toolName}`);
    }
  }
  
  if (step.usage) {
    console.log(`Tokens used: ${step.usage.totalTokens}`);
  }
};
```

---

### ToolLoopAgentOnFinishCallback

Callback type for the `onFinish` option.

```typescript
type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet = {}> = (
  event: StepResult<TOOLS> & {
    readonly steps: StepResult<TOOLS>[];
    readonly totalUsage: LanguageModelUsage;
  }
) => PromiseLike<void> | void
```

#### Parameters

- **`event`**: The final result, containing:
  - All properties from the last `StepResult`
  - `steps`: Array of all step results
  - `totalUsage`: Aggregated usage across all steps

#### Example

```typescript
const onFinish: ToolLoopAgentOnFinishCallback<typeof myTools> = async (event) => {
  console.log(`Completed in ${event.steps.length} steps`);
  console.log(`Total tokens: ${event.totalUsage.totalTokens}`);
  console.log(`Final text: ${event.text}`);
  
  // Store metrics
  await metrics.record({
    agentId: 'my-agent',
    steps: event.steps.length,
    tokens: event.totalUsage.totalTokens,
    toolCalls: event.steps.flatMap(s => s.toolCalls ?? []).length,
  });
};
```

---

### InferAgentTools

Type utility to infer the tools type from an agent.

```typescript
type InferAgentTools<AGENT> =
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never
```

#### Example

```typescript
const myAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    weather: weatherTool,
    calendar: calendarTool,
  },
});

type MyTools = InferAgentTools<typeof myAgent>;
// MyTools = { weather: typeof weatherTool, calendar: typeof calendarTool }
```

---

### InferAgentUIMessage

Type utility to infer the UI message type from an agent.

```typescript
type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>
```

#### Example

```typescript
const myAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
});

type MyMessage = InferAgentUIMessage<typeof myAgent>;

const messages: MyMessage[] = [
  { role: 'user', content: 'Hello' },
  { role: 'assistant', content: 'Hi there!' },
];
```

---

## Classes

### ToolLoopAgent

A tool loop agent that runs tools in a loop until a stop condition is met.

```typescript
class ToolLoopAgent<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
```

#### Constructor

```typescript
constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>)
```

Creates a new ToolLoopAgent with the specified settings.

**Example:**

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant',
  tools: myTools,
});
```

#### Properties

##### `version`

```typescript
readonly version: 'agent-v1'
```

The specification version.

##### `id`

```typescript
get id(): string | undefined
```

The identifier of the agent.

##### `tools`

```typescript
get tools(): TOOLS
```

The tools that the agent can use.

#### Methods

##### `generate()`

```typescript
async generate(
  options: AgentCallParameters<CALL_OPTIONS>
): Promise<GenerateTextResult<TOOLS, OUTPUT>>
```

Generates an output from the agent (non-streaming).

**Example:**

```typescript
const result = await agent.generate({
  prompt: 'What is 2 + 2?',
});

console.log(result.text); // "2 + 2 equals 4"
console.log(result.usage); // { promptTokens: 10, completionTokens: 8, ... }
```

##### `stream()`

```typescript
async stream(
  options: AgentCallParameters<CALL_OPTIONS>
): Promise<StreamTextResult<TOOLS, OUTPUT>>
```

Streams an output from the agent (streaming).

**Example:**

```typescript
const result = await agent.stream({
  prompt: 'Write a poem',
});

for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

---

## Functions

### createAgentUIStream

Runs the agent and streams the output as a UI message stream.

```typescript
async function createAgentUIStream<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  ...uiMessageStreamOptions
}): Promise<AsyncIterableStream<InferUIMessageChunk<UIMessage>>>
```

#### Parameters

- **`agent`**: The agent to run
- **`messages`**: The input UI messages
- **`options`**: Optional call options
- **`...uiMessageStreamOptions`**: Additional UI message stream options

#### Returns

An async iterable stream of UI message chunks.

#### Example

```typescript
import { createAgentUIStream } from 'ai';

const stream = await createAgentUIStream({
  agent: myAgent,
  messages: [
    { role: 'user', content: 'Hello!' },
  ],
});

for await (const chunk of stream) {
  console.log(chunk);
}
```

---

### createAgentUIStreamResponse

Runs the agent and returns a Response object with a UI message stream.

```typescript
async function createAgentUIStreamResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  headers?: Record<string, string>;
  status?: number;
  statusText?: string;
  ...uiMessageStreamOptions
}): Promise<Response>
```

#### Parameters

- **`agent`**: The agent to run
- **`messages`**: The input UI messages
- **`options`**: Optional call options
- **`headers`**: Optional response headers
- **`status`**: Optional HTTP status code
- **`statusText`**: Optional HTTP status text
- **`...uiMessageStreamOptions`**: Additional UI message stream options

#### Returns

A Response object with the UI message stream.

#### Example

```typescript
import { createAgentUIStreamResponse } from 'ai';

// Next.js App Router
export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent: myAgent,
    messages,
    headers: {
      'X-Custom-Header': 'value',
    },
  });
}
```

---

### pipeAgentUIStreamToResponse

Pipes the agent UI message stream to a Node.js ServerResponse object.

```typescript
async function pipeAgentUIStreamToResponse<
  CALL_OPTIONS = never,
  TOOLS extends ToolSet = {},
  OUTPUT extends Output = never,
  MESSAGE_METADATA = unknown,
>({
  response: ServerResponse;
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  headers?: Record<string, string>;
  status?: number;
  statusText?: string;
  ...uiMessageStreamOptions
}): Promise<void>
```

#### Parameters

- **`response`**: The Node.js ServerResponse object
- **`agent`**: The agent to run
- **`messages`**: The input UI messages
- **`options`**: Optional call options
- **`headers`**: Optional response headers
- **`status`**: Optional HTTP status code
- **`statusText`**: Optional HTTP status text
- **`...uiMessageStreamOptions`**: Additional UI message stream options

#### Returns

A promise that resolves when the stream is complete.

#### Example

```typescript
import { pipeAgentUIStreamToResponse } from 'ai';
import { createServer } from 'http';

createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') {
    const body = await getBody(req);
    const { messages } = JSON.parse(body);
    
    await pipeAgentUIStreamToResponse({
      response: res,
      agent: myAgent,
      messages,
    });
  }
}).listen(3000);
```

---

## Deprecated APIs

### Experimental_Agent

**Deprecated:** Use `ToolLoopAgent` instead.

```typescript
// Old
import { Experimental_Agent } from 'ai';
const agent = new Experimental_Agent({ ... });

// New
import { ToolLoopAgent } from 'ai';
const agent = new ToolLoopAgent({ ... });
```

### Experimental_AgentSettings

**Deprecated:** Use `ToolLoopAgentSettings` instead.

```typescript
// Old
import { Experimental_AgentSettings } from 'ai';

// New
import { ToolLoopAgentSettings } from 'ai';
```

### Experimental_InferAgentUIMessage

**Deprecated:** Use `InferAgentUIMessage` instead.

```typescript
// Old
import { Experimental_InferAgentUIMessage } from 'ai';

// New
import { InferAgentUIMessage } from 'ai';
```

---

## See Also

- [README.md](./README.md) - Module overview and usage examples
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Internal architecture documentation
- [AI SDK Documentation](https://ai-sdk.dev/docs) - Official documentation
