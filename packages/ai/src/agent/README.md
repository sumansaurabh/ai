# Agent Module Documentation

The Agent module provides a powerful abstraction for building AI agents that can use tools, execute multi-step reasoning, and generate structured outputs. This module is part of the Vercel AI SDK.

## Table of Contents

- [Overview](#overview)
- [Core Concepts](#core-concepts)
- [API Reference](#api-reference)
  - [Agent Interface](#agent-interface)
  - [ToolLoopAgent](#toolloopagent)
  - [Agent Settings](#agent-settings)
  - [UI Stream Functions](#ui-stream-functions)
  - [Type Utilities](#type-utilities)
- [Usage Examples](#usage-examples)
- [Best Practices](#best-practices)

## Overview

The Agent module enables you to create AI agents that can:

- Execute tools in a loop until a completion condition is met
- Handle multi-step reasoning with tool calls
- Generate structured outputs
- Stream responses in real-time
- Integrate with UI frameworks through message streams

## Core Concepts

### Agent

An **Agent** is an interface that receives a prompt (text or messages) and generates or streams an output consisting of steps, tool calls, data parts, etc. You can either:

1. Implement your own agent by implementing the `Agent` interface
2. Use the built-in `ToolLoopAgent` class

### Tool Loop

A **Tool Loop** is a pattern where the agent:

1. Calls the LLM with the current context
2. If the LLM returns tool calls, executes those tools
3. Adds the tool results to the context
4. Repeats until a stop condition is met

The loop continues until:
- A finish reasoning other than tool-calls is returned
- A tool that is invoked does not have an execute function
- A tool call needs approval
- A stop condition is met (default: 20 steps)

### UI Message Stream

A **UI Message Stream** is a stream of messages that can be consumed by UI frameworks to display agent progress in real-time.

## API Reference

### Agent Interface

The core interface that all agents must implement.

```typescript
interface Agent<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output>
```

#### Properties

- **`version`**: `'agent-v1'` - The specification version of the agent interface
- **`id`**: `string | undefined` - The unique identifier of the agent
- **`tools`**: `TOOLS` - The tools that the agent can use

#### Methods

##### `generate(options: AgentCallParameters<CALL_OPTIONS>)`

Generates an output from the agent (non-streaming).

**Parameters:**
- `options.prompt` or `options.messages` - The input prompt or messages
- `options.options` - Optional call-specific options

**Returns:** `PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>`

##### `stream(options: AgentCallParameters<CALL_OPTIONS>)`

Streams an output from the agent (streaming).

**Parameters:**
- `options.prompt` or `options.messages` - The input prompt or messages
- `options.options` - Optional call-specific options

**Returns:** `PromiseLike<StreamTextResult<TOOLS, OUTPUT>>`

---

### ToolLoopAgent

The default implementation of the Agent interface that runs tools in a loop.

```typescript
class ToolLoopAgent<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output>
```

#### Constructor

```typescript
new ToolLoopAgent(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>)
```

#### Example

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    weather: {
      description: 'Get the weather for a location',
      parameters: z.object({
        location: z.string(),
      }),
      execute: async ({ location }) => {
        // Fetch weather data
        return { temperature: 72, condition: 'sunny' };
      },
    },
  },
  instructions: 'You are a helpful weather assistant.',
});

const result = await agent.generate({
  prompt: 'What is the weather in San Francisco?',
});
```

---

### Agent Settings

Configuration options for creating an agent.

```typescript
type ToolLoopAgentSettings<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output>
```

#### Core Settings

- **`model`**: `LanguageModel` (required) - The language model to use
- **`id`**: `string` (optional) - The unique identifier for the agent
- **`instructions`**: `string` (optional) - System instructions for the agent
- **`tools`**: `TOOLS` (optional) - The tools that the model can call
- **`toolChoice`**: `ToolChoice<TOOLS>` (optional) - The tool choice strategy (default: 'auto')

#### Control Settings

- **`stopWhen`**: `StopCondition<TOOLS> | Array<StopCondition<TOOLS>>` (optional) - Condition for stopping the generation (default: `stepCountIs(20)`)
- **`activeTools`**: `Array<keyof TOOLS>` (optional) - Limits the tools available for the model to call
- **`output`**: `OUTPUT` (optional) - Specification for generating structured outputs

#### Model Parameters

- **`maxOutputTokens`**: `number` (optional) - Maximum number of tokens to generate
- **`temperature`**: `number` (optional) - Sampling temperature
- **`topP`**: `number` (optional) - Nucleus sampling parameter
- **`topK`**: `number` (optional) - Top-k sampling parameter
- **`presencePenalty`**: `number` (optional) - Presence penalty
- **`frequencyPenalty`**: `number` (optional) - Frequency penalty
- **`stopSequences`**: `string[]` (optional) - Sequences that stop generation
- **`seed`**: `number` (optional) - Random seed for reproducibility

#### Callbacks

- **`onStepFinish`**: `ToolLoopAgentOnStepFinishCallback<TOOLS>` (optional) - Called when each step (LLM call) is finished
- **`onFinish`**: `ToolLoopAgentOnFinishCallback<TOOLS>` (optional) - Called when all steps are finished

#### Advanced Settings

- **`prepareStep`**: `PrepareStepFunction<TOOLS>` (optional) - Function to provide different settings for each step
- **`prepareCall`**: `Function` (optional) - Function to prepare parameters for the generateText or streamText call
- **`experimental_repairToolCall`**: `ToolCallRepairFunction<TOOLS>` (optional) - Function to repair failed tool call parsing
- **`experimental_telemetry`**: `TelemetrySettings` (optional) - Telemetry configuration
- **`experimental_context`**: `unknown` (optional) - Context passed into tool calls
- **`providerOptions`**: `ProviderOptions` (optional) - Provider-specific options
- **`callOptionsSchema`**: `FlexibleSchema<CALL_OPTIONS>` (optional) - Schema for call options

---

### UI Stream Functions

Functions for creating and managing UI message streams from agents.

#### `createAgentUIStream`

Runs the agent and streams the output as a UI message stream.

```typescript
async function createAgentUIStream<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>,
  messages: unknown[],
  options?: CALL_OPTIONS,
  ...uiMessageStreamOptions
}): Promise<AsyncIterableStream<InferUIMessageChunk<UIMessage>>>
```

**Parameters:**
- `agent` - The agent to run
- `messages` - The input UI messages
- `options` - Optional call-specific options
- `uiMessageStreamOptions` - Additional UI message stream options

**Returns:** An async iterable stream of UI message chunks

#### `createAgentUIStreamResponse`

Runs the agent and returns a Response object with a UI message stream.

```typescript
async function createAgentUIStreamResponse<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>,
  messages: unknown[],
  options?: CALL_OPTIONS,
  headers?: HeadersInit,
  status?: number,
  statusText?: string,
  consumeSseStream?: boolean,
  ...uiMessageStreamOptions
}): Promise<Response>
```

**Parameters:**
- `agent` - The agent to run
- `messages` - The input UI messages
- `options` - Optional call-specific options
- `headers` - HTTP headers for the response
- `status` - HTTP status code
- `statusText` - HTTP status text
- `consumeSseStream` - Whether to consume the SSE stream

**Returns:** A Response object with the UI message stream

#### `pipeAgentUIStreamToResponse`

Pipes the agent UI message stream to a Node.js ServerResponse object.

```typescript
async function pipeAgentUIStreamToResponse<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  response: ServerResponse,
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>,
  messages: unknown[],
  options?: CALL_OPTIONS,
  ...responseInit
}): Promise<void>
```

**Parameters:**
- `response` - The Node.js ServerResponse object
- `agent` - The agent to run
- `messages` - The input UI messages
- `options` - Optional call-specific options

---

### Type Utilities

#### `InferAgentTools<AGENT>`

Infers the type of the tools of an agent.

```typescript
type InferAgentTools<AGENT> = AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
```

#### `InferAgentUIMessage<AGENT>`

Infers the UI message type of an agent.

```typescript
type InferAgentUIMessage<AGENT> = UIMessage<never, never, InferUITools<InferAgentTools<AGENT>>>;
```

---

### Callbacks

#### `ToolLoopAgentOnStepFinishCallback`

Callback that is called when each step (LLM call) is finished, including intermediate steps.

```typescript
type ToolLoopAgentOnStepFinishCallback<TOOLS extends ToolSet> = (
  stepResult: StepResult<TOOLS>
) => Promise<void> | void;
```

**Parameters:**
- `stepResult` - The result of the step, including:
  - `text` - The generated text
  - `toolCalls` - The tool calls made in this step
  - `toolResults` - The results of the tool calls
  - `finishReason` - The reason the step finished
  - `usage` - Token usage for this step

#### `ToolLoopAgentOnFinishCallback`

Callback that is called when all steps are finished and the response is complete.

```typescript
type ToolLoopAgentOnFinishCallback<TOOLS extends ToolSet> = (
  event: StepResult<TOOLS> & {
    readonly steps: StepResult<TOOLS>[];
    readonly totalUsage: LanguageModelUsage;
  }
) => PromiseLike<void> | void;
```

**Parameters:**
- `event` - The final result, including:
  - All properties from the final step result
  - `steps` - Details for all steps
  - `totalUsage` - Total usage for all steps (sum of all step usage)

---

## Usage Examples

### Basic Agent with Tools

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get the current weather for a location',
      parameters: z.object({
        location: z.string().describe('The city and state, e.g. San Francisco, CA'),
      }),
      execute: async ({ location }) => {
        // In a real app, you would call a weather API
        return {
          location,
          temperature: 72,
          condition: 'sunny',
        };
      },
    },
  },
  instructions: 'You are a helpful weather assistant. Always use the getWeather tool to get current weather information.',
});

// Generate a response
const result = await agent.generate({
  prompt: 'What is the weather like in San Francisco?',
});

console.log(result.text);
```

### Streaming Agent Response

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
});

// Stream the response
const result = await agent.stream({
  prompt: 'Tell me about the weather in multiple cities',
});

// Consume the stream
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Agent with Callbacks

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  onStepFinish: (stepResult) => {
    console.log('Step finished:', {
      text: stepResult.text,
      toolCalls: stepResult.toolCalls?.length || 0,
      usage: stepResult.usage,
    });
  },
  onFinish: (result) => {
    console.log('Agent finished:', {
      totalSteps: result.steps.length,
      totalUsage: result.totalUsage,
    });
  },
});

const result = await agent.generate({
  prompt: 'What is the weather in San Francisco and New York?',
});
```

### Agent with Custom Stop Condition

```typescript
import { ToolLoopAgent, stepCountIs, toolCallCountIs } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  // Stop after 10 steps OR after 5 tool calls
  stopWhen: [stepCountIs(10), toolCallCountIs(5)],
});
```

### Agent with UI Stream (Next.js)

```typescript
import { ToolLoopAgent, createAgentUIStreamResponse } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
});

export async function POST(req: Request) {
  const { messages } = await req.json();

  return createAgentUIStreamResponse({
    agent,
    messages,
  });
}
```

### Agent with Structured Output

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  output: z.object({
    cities: z.array(z.object({
      name: z.string(),
      temperature: z.number(),
      condition: z.string(),
    })),
  }),
});

const result = await agent.generate({
  prompt: 'Get the weather for San Francisco and New York',
});

console.log(result.output);
// { cities: [{ name: 'San Francisco', temperature: 72, condition: 'sunny' }, ...] }
```

### Agent with Dynamic Call Options

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  callOptionsSchema: z.object({
    userId: z.string(),
    language: z.string().optional(),
  }),
  prepareCall: async (options) => {
    // Customize the call based on options
    const userPreferences = await getUserPreferences(options.options.userId);
    
    return {
      ...options,
      instructions: `You are a helpful assistant. Respond in ${options.options.language || 'English'}.`,
      temperature: userPreferences.creativity,
    };
  },
});

const result = await agent.generate({
  prompt: 'What is the weather?',
  options: {
    userId: 'user123',
    language: 'Spanish',
  },
});
```

---

## Best Practices

### 1. Define Clear Tool Descriptions

Tools should have clear, descriptive names and descriptions that help the LLM understand when to use them.

```typescript
tools: {
  getWeather: {
    description: 'Get the current weather for a specific location. Use this when the user asks about weather conditions.',
    // ...
  },
}
```

### 2. Use Appropriate Stop Conditions

Set reasonable stop conditions to prevent infinite loops while allowing enough steps for complex tasks.

```typescript
stopWhen: stepCountIs(20), // Default is reasonable for most cases
```

### 3. Handle Tool Errors Gracefully

Implement error handling in your tool execute functions:

```typescript
execute: async ({ location }) => {
  try {
    const weather = await fetchWeather(location);
    return weather;
  } catch (error) {
    return { error: 'Failed to fetch weather data' };
  }
},
```

### 4. Use Callbacks for Monitoring

Implement callbacks to monitor agent behavior and debug issues:

```typescript
onStepFinish: (stepResult) => {
  // Log or store step results for debugging
  logger.info('Step completed', stepResult);
},
```

### 5. Optimize Token Usage

Use `maxOutputTokens` and appropriate model selection to control costs:

```typescript
model: openai('gpt-4-turbo'), // Use turbo models for better cost/performance
maxOutputTokens: 1000, // Limit output length
```

### 6. Validate Tool Parameters

Use Zod schemas to validate tool parameters:

```typescript
parameters: z.object({
  location: z.string().min(1).describe('The location to get weather for'),
  units: z.enum(['celsius', 'fahrenheit']).default('celsius'),
}),
```

### 7. Use Structured Outputs for Predictable Results

When you need predictable output formats, use the `output` option:

```typescript
output: z.object({
  summary: z.string(),
  data: z.array(z.any()),
}),
```

### 8. Implement Tool Approval for Sensitive Operations

For tools that perform sensitive operations, implement approval mechanisms:

```typescript
tools: {
  deleteFile: {
    description: 'Delete a file',
    parameters: z.object({ path: z.string() }),
    // Don't provide execute function to require manual approval
  },
}
```

---

## Migration Guide

### From Experimental API

If you're using the experimental agent API, migrate to the stable API:

```typescript
// Old (experimental)
import { Experimental_Agent } from 'ai';
const agent = new Experimental_Agent({ /* ... */ });

// New (stable)
import { ToolLoopAgent } from 'ai';
const agent = new ToolLoopAgent({ /* ... */ });
```

The API is largely the same, but the stable version includes:
- Better TypeScript types
- Improved error handling
- More flexible configuration options

---

## Related Documentation

- [Generate Text API](../generate-text/README.md)
- [Stream Text API](../generate-text/README.md)
- [Tools Documentation](../generate-text/README.md)
- [UI Message Stream](../ui-message-stream/README.md)

---

## Support

For issues, questions, or contributions:
- GitHub: https://github.com/vercel/ai
- Documentation: https://ai-sdk.dev/docs
- Discord: https://discord.gg/vercel

---

## License

Apache-2.0
