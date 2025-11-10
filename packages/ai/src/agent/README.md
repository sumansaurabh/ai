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

A **Tool Loop Agent** runs tools in a loop where:

1. It calls the LLM
2. If there are tool calls, it executes the tools
3. It calls the LLM again with the tool results
4. The loop continues until a stop condition is met

The loop stops when:
- A finish reasoning other than tool-calls is returned
- A tool that is invoked does not have an execute function
- A tool call needs approval
- A stop condition is met (default: 20 steps)

## API Reference

### Agent Interface

The core `Agent` interface that all agents must implement.

```typescript
interface Agent<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  
  generate(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;
  stream(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}
```

#### Properties

- **`version`**: The specification version of the agent interface (`'agent-v1'`)
- **`id`**: Optional identifier for the agent
- **`tools`**: The tools that the agent can use

#### Methods

- **`generate(options)`**: Generates an output from the agent (non-streaming)
- **`stream(options)`**: Streams an output from the agent (streaming)

#### AgentCallParameters

```typescript
type AgentCallParameters<CALL_OPTIONS> = {
  options?: CALL_OPTIONS;
} & (
  | { prompt: string | Array<ModelMessage>; messages?: never }
  | { messages: Array<ModelMessage>; prompt?: never }
);
```

You can provide either `prompt` or `messages`, but not both.

### ToolLoopAgent

The main implementation of the Agent interface that runs tools in a loop.

```typescript
class ToolLoopAgent<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output>
  implements Agent<CALL_OPTIONS, TOOLS, OUTPUT>
```

#### Constructor

```typescript
constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>)
```

#### Example

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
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
});

// Generate a response
const result = await agent.generate({
  prompt: 'What is the weather in San Francisco?',
});

// Stream a response
const stream = await agent.stream({
  prompt: 'What is the weather in San Francisco?',
});
```

### Agent Settings

Configuration options for creating a `ToolLoopAgent`.

```typescript
type ToolLoopAgentSettings<CALL_OPTIONS, TOOLS extends ToolSet, OUTPUT extends Output>
```

#### Core Settings

- **`id`** (optional): The identifier for the agent
- **`instructions`** (optional): System instructions for the agent
- **`model`** (required): The language model to use
- **`tools`** (optional): The tools that the model can call
- **`toolChoice`** (optional): The tool choice strategy (default: `'auto'`)

#### Advanced Settings

- **`stopWhen`**: Condition for stopping the generation (default: `stepCountIs(20)`)
- **`activeTools`**: Limits the tools available for the model to call
- **`output`**: Optional specification for generating structured outputs
- **`prepareStep`**: Function to provide different settings for each step
- **`experimental_repairToolCall`**: Function to repair failed tool call parsing

#### Callbacks

- **`onStepFinish`**: Called when each step (LLM call) is finished
  ```typescript
  type ToolLoopAgentOnStepFinishCallback<TOOLS> = (
    stepResult: StepResult<TOOLS>
  ) => Promise<void> | void;
  ```

- **`onFinish`**: Called when all steps are finished
  ```typescript
  type ToolLoopAgentOnFinishCallback<TOOLS> = (
    event: StepResult<TOOLS> & {
      readonly steps: StepResult<TOOLS>[];
      readonly totalUsage: LanguageModelUsage;
    }
  ) => PromiseLike<void> | void;
  ```

#### Call Options

- **`callOptionsSchema`**: Schema for validating call options
- **`prepareCall`**: Function to prepare parameters for the generateText or streamText call

#### Model Parameters

Standard model parameters like:
- `maxOutputTokens`
- `temperature`
- `topP`, `topK`
- `presencePenalty`, `frequencyPenalty`
- `stopSequences`
- `seed`
- `headers`

#### Other Settings

- **`experimental_telemetry`**: Optional telemetry configuration
- **`providerOptions`**: Additional provider-specific options
- **`experimental_context`**: Context passed into tool calls

### UI Stream Functions

Functions for integrating agents with UI frameworks.

#### createAgentUIStream

Runs the agent and streams the output as a UI message stream.

```typescript
async function createAgentUIStream<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  ...uiMessageStreamOptions
}): Promise<AsyncIterableStream<InferUIMessageChunk<UIMessage>>>
```

**Example:**

```typescript
import { createAgentUIStream } from 'ai';

const stream = await createAgentUIStream({
  agent: myAgent,
  messages: [
    { role: 'user', content: 'Hello!' }
  ],
});

for await (const chunk of stream) {
  console.log(chunk);
}
```

#### createAgentUIStreamResponse

Runs the agent and returns a Response object with a UI message stream.

```typescript
async function createAgentUIStreamResponse<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  headers?: Record<string, string>;
  status?: number;
  statusText?: string;
  ...uiMessageStreamOptions
}): Promise<Response>
```

**Example:**

```typescript
import { createAgentUIStreamResponse } from 'ai';

export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent: myAgent,
    messages,
  });
}
```

#### pipeAgentUIStreamToResponse

Pipes the agent UI message stream to a Node.js ServerResponse object.

```typescript
async function pipeAgentUIStreamToResponse<CALL_OPTIONS, TOOLS, OUTPUT, MESSAGE_METADATA>({
  response: ServerResponse;
  agent: Agent<CALL_OPTIONS, TOOLS, OUTPUT>;
  messages: unknown[];
  options?: CALL_OPTIONS;
  ...uiMessageStreamOptions
}): Promise<void>
```

**Example:**

```typescript
import { pipeAgentUIStreamToResponse } from 'ai';
import { createServer } from 'http';

createServer(async (req, res) => {
  await pipeAgentUIStreamToResponse({
    response: res,
    agent: myAgent,
    messages: [{ role: 'user', content: 'Hello!' }],
  });
}).listen(3000);
```

### Type Utilities

#### InferAgentTools

Infers the type of the tools of an agent.

```typescript
type InferAgentTools<AGENT> = 
  AGENT extends Agent<any, infer TOOLS, any> ? TOOLS : never;
```

#### InferAgentUIMessage

Infers the UI message type of an agent.

```typescript
type InferAgentUIMessage<AGENT> = UIMessage<
  never,
  never,
  InferUITools<InferAgentTools<AGENT>>
>;
```

## Usage Examples

### Basic Agent with Tools

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const weatherAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a weather assistant.',
  tools: {
    getWeather: {
      description: 'Get current weather for a location',
      parameters: z.object({
        location: z.string().describe('City name'),
      }),
      execute: async ({ location }) => {
        // Call weather API
        return { temp: 72, condition: 'sunny' };
      },
    },
  },
});

const result = await weatherAgent.generate({
  prompt: 'What is the weather in New York?',
});

console.log(result.text);
```

### Agent with Callbacks

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onStepFinish: async (stepResult) => {
    console.log('Step finished:', stepResult.stepType);
    console.log('Tool calls:', stepResult.toolCalls);
  },
  onFinish: async (event) => {
    console.log('Total steps:', event.steps.length);
    console.log('Total tokens:', event.totalUsage.totalTokens);
  },
});
```

### Agent with Custom Stop Condition

```typescript
import { stepCountIs, toolCallCountIs } from 'ai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: [
    stepCountIs(10),
    toolCallCountIs(5),
  ],
});
```

### Agent with Structured Output

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  output: z.object({
    summary: z.string(),
    confidence: z.number(),
  }),
});

const result = await agent.generate({
  prompt: 'Analyze this data...',
});

console.log(result.output); // { summary: '...', confidence: 0.95 }
```

### Streaming Agent in Next.js

```typescript
// app/api/chat/route.ts
import { createAgentUIStreamResponse } from 'ai';
import { myAgent } from '@/lib/agent';

export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent: myAgent,
    messages,
  });
}
```

### Agent with Dynamic Call Options

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  callOptionsSchema: z.object({
    userId: z.string(),
    context: z.string().optional(),
  }),
  prepareCall: async (options) => {
    // Fetch user-specific data
    const userData = await fetchUserData(options.options.userId);
    
    return {
      ...options,
      instructions: `User context: ${userData.preferences}`,
    };
  },
});

const result = await agent.generate({
  prompt: 'Help me with this task',
  options: { userId: '123', context: 'work' },
});
```

## Best Practices

### 1. Set Appropriate Stop Conditions

Always set a reasonable stop condition to prevent infinite loops:

```typescript
import { stepCountIs } from 'ai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: stepCountIs(15), // Prevent excessive API calls
});
```

### 2. Use Callbacks for Monitoring

Implement callbacks to monitor agent behavior and usage:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onStepFinish: async (step) => {
    // Log each step for debugging
    logger.info('Step completed', {
      type: step.stepType,
      toolCalls: step.toolCalls?.length,
    });
  },
  onFinish: async (event) => {
    // Track total usage
    analytics.track('agent_completion', {
      steps: event.steps.length,
      tokens: event.totalUsage.totalTokens,
    });
  },
});
```

### 3. Provide Clear Instructions

Give your agent clear, specific instructions:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `
    You are a customer support agent.
    - Always be polite and professional
    - Use tools to look up customer information
    - Escalate to human if the issue is complex
  `,
  tools: myTools,
});
```

### 4. Handle Tool Errors Gracefully

Implement error handling in your tool execute functions:

```typescript
const tools = {
  fetchData: {
    description: 'Fetch data from API',
    parameters: z.object({ id: z.string() }),
    execute: async ({ id }) => {
      try {
        const data = await api.fetch(id);
        return data;
      } catch (error) {
        return {
          error: true,
          message: 'Failed to fetch data',
        };
      }
    },
  },
};
```

### 5. Use Type Safety

Leverage TypeScript's type system for better developer experience:

```typescript
import { InferAgentTools, InferAgentUIMessage } from 'ai';

const myAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
});

// Infer types from agent
type MyAgentTools = InferAgentTools<typeof myAgent>;
type MyAgentMessage = InferAgentUIMessage<typeof myAgent>;
```

### 6. Optimize Token Usage

Use `activeTools` to limit available tools per request:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    weather: weatherTool,
    calendar: calendarTool,
    email: emailTool,
  },
  prepareCall: async (options) => {
    // Only enable relevant tools based on context
    const activeTools = determineActiveTools(options.prompt);
    return {
      ...options,
      activeTools,
    };
  },
});
```

### 7. Test Your Agents

Write tests for your agents:

```typescript
import { describe, it, expect } from 'vitest';

describe('WeatherAgent', () => {
  it('should fetch weather for a location', async () => {
    const result = await weatherAgent.generate({
      prompt: 'What is the weather in London?',
    });
    
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].toolName).toBe('getWeather');
  });
});
```

## Migration Guide

### From Experimental_Agent to ToolLoopAgent

The `Experimental_Agent` has been renamed to `ToolLoopAgent`. Update your imports:

```typescript
// Before
import { Experimental_Agent } from 'ai';
const agent = new Experimental_Agent({ ... });

// After
import { ToolLoopAgent } from 'ai';
const agent = new ToolLoopAgent({ ... });
```

### From Experimental_AgentSettings to ToolLoopAgentSettings

```typescript
// Before
import { Experimental_AgentSettings } from 'ai';

// After
import { ToolLoopAgentSettings } from 'ai';
```

## Related Documentation

- [AI SDK Documentation](https://ai-sdk.dev/docs)
- [Tool Calling Guide](https://ai-sdk.dev/docs/guides/tool-calling)
- [Streaming Guide](https://ai-sdk.dev/docs/guides/streaming)
- [Structured Output Guide](https://ai-sdk.dev/docs/guides/structured-output)

## Support

For issues and questions:
- [GitHub Issues](https://github.com/vercel/ai/issues)
- [Documentation](https://ai-sdk.dev/docs)
- [Discord Community](https://discord.gg/vercel)
