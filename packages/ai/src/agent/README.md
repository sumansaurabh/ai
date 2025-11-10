# Agent Module Documentation

This directory contains the core agent implementation for the AI SDK. The agent system provides a powerful abstraction for building AI applications that can use tools, maintain conversation state, and execute complex multi-step workflows.

## Overview

The agent module consists of:

- **Core Interface** (`agent.ts`): Base `Agent` interface that all agents implement
- **Tool Loop Agent** (`tool-loop-agent.ts`): Standard implementation that executes tools in a loop
- **Configuration** (`tool-loop-agent-settings.ts`): Comprehensive settings for agent behavior
- **UI Streaming** (`create-agent-ui-stream.ts`, `create-agent-ui-stream-response.ts`, `pipe-agent-ui-stream-to-response.ts`): Functions for streaming agent responses to UIs
- **Type Utilities** (`infer-agent-tools.ts`, `infer-agent-ui-message.ts`): Helper types for type inference
- **Callbacks** (`tool-loop-agent-on-step-finish-callback.ts`, `tool-loop-agent-on-finish-callback.ts`): Lifecycle hooks

## Key Concepts

### Agent Interface

The `Agent` interface is the core abstraction that defines how agents work:

```typescript
interface Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  
  generate(options: AgentCallParameters<CALL_OPTIONS>): Promise<GenerateTextResult<TOOLS, OUTPUT>>;
  stream(options: AgentCallParameters<CALL_OPTIONS>): Promise<StreamTextResult<TOOLS, OUTPUT>>;
}
```

### Tool Loop Agent

The `ToolLoopAgent` is the standard implementation that:
1. Calls the LLM with the current conversation state
2. Executes any requested tool calls
3. Adds tool results to the conversation
4. Repeats until a completion condition is met

The loop stops when:
- The LLM returns a finish reason other than 'tool-calls'
- A tool doesn't have an execute function
- A tool call requires approval
- A stop condition is met (default: 20 steps)

## Usage Examples

### Basic Agent

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get current weather for a city',
      parameters: z.object({
        city: z.string().describe('City name')
      }),
      execute: async ({ city }) => {
        return { temperature: 72, condition: 'sunny' };
      }
    }
  }
});

const result = await agent.generate({
  prompt: 'What is the weather in San Francisco?'
});
```

### Agent with Callbacks

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  onStepFinish: async (step) => {
    console.log(`Step ${step.stepNumber}: ${step.text}`);
  },
  onFinish: async (result) => {
    console.log(`Completed in ${result.steps.length} steps`);
    console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
  }
});
```

### Streaming to UI

```typescript
// Next.js App Router
export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent,
    messages
  });
}

// Express.js
app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  
  await pipeAgentUIStreamToResponse({
    response: res,
    agent,
    messages
  });
});
```

### Custom Stop Conditions

```typescript
import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  stopWhen: [
    stepCountIs(10),
    noToolCallsIn(2)
  ]
});
```

### Structured Output

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  output: z.object({
    summary: z.string(),
    keyPoints: z.array(z.string()),
    sentiment: z.enum(['positive', 'negative', 'neutral'])
  })
});

const result = await agent.generate({
  prompt: 'Analyze this article...'
});

console.log(result.output); // Typed and validated
```

## Configuration Options

The `ToolLoopAgentSettings` type provides extensive configuration:

- **Model Settings**: `model`, `temperature`, `maxOutputTokens`, etc.
- **Tools**: `tools`, `toolChoice`, `activeTools`
- **Control Flow**: `stopWhen`, `prepareStep`, `prepareCall`
- **Callbacks**: `onStepFinish`, `onFinish`
- **Output**: `output` for structured generation
- **Advanced**: `experimental_context`, `experimental_repairToolCall`, `experimental_telemetry`

## Type Utilities

### InferAgentTools

Extract the tools type from an agent:

```typescript
type MyAgentTools = InferAgentTools<typeof agent>;
```

### InferAgentUIMessage

Get the properly typed UI message for an agent:

```typescript
type ChatMessage = InferAgentUIMessage<typeof agent>;

const messages: ChatMessage[] = [
  { role: 'user', content: 'Hello' }
];
```

## Best Practices

1. **Use Callbacks for Monitoring**: Implement `onStepFinish` and `onFinish` for logging, analytics, and cost tracking
2. **Set Appropriate Stop Conditions**: Prevent infinite loops with reasonable step limits
3. **Type Your Messages**: Use `InferAgentUIMessage` for type-safe message handling
4. **Handle Errors**: Check tool results for errors in callbacks
5. **Stream for UX**: Use streaming for better user experience in interactive applications
6. **Monitor Costs**: Track token usage in `onFinish` callback

## API Reference

For detailed API documentation, see the JSDoc comments in each file:

- [`agent.ts`](./agent.ts) - Core Agent interface
- [`tool-loop-agent.ts`](./tool-loop-agent.ts) - ToolLoopAgent implementation
- [`tool-loop-agent-settings.ts`](./tool-loop-agent-settings.ts) - Configuration options
- [`create-agent-ui-stream.ts`](./create-agent-ui-stream.ts) - UI streaming
- [`create-agent-ui-stream-response.ts`](./create-agent-ui-stream-response.ts) - HTTP Response streaming
- [`pipe-agent-ui-stream-to-response.ts`](./pipe-agent-ui-stream-to-response.ts) - Node.js streaming

## Advanced Patterns

### Multi-Agent Systems

Coordinate multiple agents for complex workflows:

```typescript
const researchAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { webSearch, readDocument }
});

const writerAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { formatText, checkGrammar }
});

// Research phase
const research = await researchAgent.generate({
  prompt: 'Research the topic of quantum computing'
});

// Writing phase using research results
const article = await writerAgent.generate({
  prompt: `Write an article based on this research: ${research.text}`
});
```

### Dynamic Tool Selection

Conditionally enable tools based on context:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    readFile: { ... },
    writeFile: { ... },
    deleteFile: { ... }
  },
  prepareStep: async ({ stepNumber, previousSteps }) => {
    // Only allow write operations after step 3
    if (stepNumber <= 3) {
      return { activeTools: ['readFile'] };
    }
    return { activeTools: ['readFile', 'writeFile', 'deleteFile'] };
  }
});
```

### Error Recovery

Implement robust error handling:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    apiCall: {
      description: 'Call external API',
      parameters: z.object({ endpoint: z.string() }),
      execute: async ({ endpoint }) => {
        try {
          const response = await fetch(endpoint);
          return await response.json();
        } catch (error) {
          // Return error information for the agent to handle
          return {
            error: true,
            message: error.message,
            suggestion: 'Try a different endpoint or check connectivity'
          };
        }
      }
    }
  },
  onStepFinish: async (step) => {
    // Monitor for errors and log
    const hasErrors = step.toolResults.some(r => r.result?.error);
    if (hasErrors) {
      console.error('Step encountered errors:', step.toolResults);
    }
  }
});
```

### Caching and Optimization

Optimize performance with caching:

```typescript
const cache = new Map();

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    expensiveOperation: {
      description: 'Perform expensive computation',
      parameters: z.object({ input: z.string() }),
      execute: async ({ input }) => {
        // Check cache first
        if (cache.has(input)) {
          return { cached: true, result: cache.get(input) };
        }
        
        // Perform operation
        const result = await performExpensiveOperation(input);
        cache.set(input, result);
        return { cached: false, result };
      }
    }
  }
});
```

## Troubleshooting

### Common Issues

#### Agent Loops Indefinitely

**Problem**: Agent continues calling tools without stopping.

**Solution**: Set appropriate stop conditions:

```typescript
import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  stopWhen: [
    stepCountIs(15),        // Hard limit
    noToolCallsIn(2)        // Stop if no tools called in 2 steps
  ]
});
```

#### High Token Usage

**Problem**: Agent uses too many tokens, increasing costs.

**Solution**: Monitor and limit token usage:

```typescript
let totalTokens = 0;
const MAX_TOKENS = 10000;

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  maxOutputTokens: 500,  // Limit per step
  onStepFinish: async (step) => {
    totalTokens += step.usage.totalTokens;
    if (totalTokens > MAX_TOKENS) {
      throw new Error('Token limit exceeded');
    }
  }
});
```

#### Tool Execution Errors

**Problem**: Tools fail during execution.

**Solution**: Implement proper error handling in tools:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    myTool: {
      description: 'My tool',
      parameters: z.object({ param: z.string() }),
      execute: async ({ param }) => {
        try {
          return await riskyOperation(param);
        } catch (error) {
          // Return structured error for agent to understand
          return {
            success: false,
            error: error.message,
            suggestion: 'Try with different parameters'
          };
        }
      }
    }
  }
});
```

#### Type Errors with Messages

**Problem**: TypeScript errors when passing messages to agent.

**Solution**: Use `InferAgentUIMessage` for proper typing:

```typescript
import { InferAgentUIMessage } from '@ai-sdk/agent';

type Message = InferAgentUIMessage<typeof agent>;

const messages: Message[] = [
  { role: 'user', content: 'Hello' }
];

await agent.generate({ messages });
```

### Performance Tips

1. **Use Streaming for Long Responses**: Stream results to reduce perceived latency
2. **Limit Tool Complexity**: Keep tool execution fast and focused
3. **Set Reasonable Stop Conditions**: Prevent unnecessary iterations
4. **Monitor Token Usage**: Track costs in `onFinish` callback
5. **Cache Tool Results**: Avoid redundant expensive operations
6. **Use Appropriate Models**: Balance capability vs. cost (GPT-3.5 vs GPT-4)

### Debugging

Enable detailed logging:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  onStepFinish: async (step) => {
    console.log('=== Step', step.stepNumber, '===');
    console.log('Text:', step.text);
    console.log('Tool Calls:', step.toolCalls.map(tc => ({
      name: tc.toolName,
      args: tc.args
    })));
    console.log('Tool Results:', step.toolResults.map(tr => ({
      name: tr.toolName,
      result: tr.result
    })));
    console.log('Usage:', step.usage);
    console.log('Finish Reason:', step.finishReason);
  },
  onFinish: async (result) => {
    console.log('=== Final Result ===');
    console.log('Total Steps:', result.steps.length);
    console.log('Total Tokens:', result.totalUsage.totalTokens);
    console.log('Final Text:', result.text);
  }
});
```

## Migration Guide

### From Experimental API

If you're using the experimental agent API, migrate to the stable API:

```typescript
// Old (Experimental)
import { Experimental_Agent } from '@ai-sdk/agent';
const agent = new Experimental_Agent({ ... });

// New (Stable)
import { ToolLoopAgent } from '@ai-sdk/agent';
const agent = new ToolLoopAgent({ ... });
```

The API is identical; only the import names have changed.

## Version

Current agent interface version: `agent-v1`

This version identifier ensures backwards compatibility as the agent interface evolves.

## Contributing

When contributing to the agent module:

1. Maintain backwards compatibility with `agent-v1` interface
2. Add comprehensive JSDoc comments to all public APIs
3. Include usage examples in documentation
4. Add tests for new features
5. Update this README with new capabilities

## Related Documentation

- [Generate Text API](../generate-text/README.md)
- [Stream Text API](../generate-text/README.md)
- [Tool System](../generate-text/README.md)
- [UI Message Streams](../ui-message-stream/README.md)
