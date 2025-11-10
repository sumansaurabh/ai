# Agent Quick Start Guide

Get started with the AI SDK agent system in 5 minutes.

## Installation

```bash
npm install @ai-sdk/agent @ai-sdk/openai zod
```

## Your First Agent

### Step 1: Create a Simple Agent

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.'
});

const result = await agent.generate({
  prompt: 'What is the capital of France?'
});

console.log(result.text); // "The capital of France is Paris."
```

### Step 2: Add Tools

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant. Use tools when needed.',
  
  tools: {
    getWeather: {
      description: 'Get current weather for a city',
      parameters: z.object({
        city: z.string().describe('The city name')
      }),
      execute: async ({ city }) => {
        // Call your weather API here
        return {
          temperature: 72,
          condition: 'sunny',
          city
        };
      }
    }
  }
});

const result = await agent.generate({
  prompt: 'What is the weather in San Francisco?'
});

console.log(result.text);
// "The weather in San Francisco is currently sunny with a temperature of 72°F."
```

### Step 3: Add Monitoring

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
  tools: { ... },
  
  onStepFinish: async (step) => {
    console.log(`Step ${step.stepNumber}: ${step.toolCalls.length} tools used`);
  },
  
  onFinish: async (result) => {
    console.log(`Completed in ${result.steps.length} steps`);
    console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
  }
});
```

## Web Integration

### Next.js App Router

```typescript
// app/api/chat/route.ts
import { createAgentUIStreamResponse, ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.'
});

export async function POST(req: Request) {
  const { messages } = await req.json();
  
  return createAgentUIStreamResponse({
    agent,
    messages
  });
}
```

### Express.js

```typescript
import express from 'express';
import { pipeAgentUIStreamToResponse, ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

const app = express();
app.use(express.json());

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.'
});

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  
  await pipeAgentUIStreamToResponse({
    response: res,
    agent,
    messages
  });
});

app.listen(3000);
```

## Streaming

```typescript
const result = await agent.stream({
  prompt: 'Write a short story'
});

// Stream text as it's generated
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

## Common Patterns

### Multiple Tools

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    search: {
      description: 'Search the web',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        return await searchAPI(query);
      }
    },
    
    calculate: {
      description: 'Perform calculations',
      parameters: z.object({ expression: z.string() }),
      execute: async ({ expression }) => {
        return { result: eval(expression) };
      }
    },
    
    getTime: {
      description: 'Get current time',
      parameters: z.object({}),
      execute: async () => {
        return { time: new Date().toISOString() };
      }
    }
  }
});
```

### Stop Conditions

```typescript
import { stepCountIs, noToolCallsIn } from '@ai-sdk/agent';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... },
  
  // Stop after 10 steps OR if no tools called in last 2 steps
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
    sentiment: z.enum(['positive', 'negative', 'neutral']),
    keyPoints: z.array(z.string())
  })
});

const result = await agent.generate({
  prompt: 'Analyze this article: ...'
});

console.log(result.output.summary);
console.log(result.output.sentiment);
console.log(result.output.keyPoints);
```

## Configuration Options

### Model Parameters

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  temperature: 0.7,        // Creativity (0-2)
  maxOutputTokens: 1000,   // Max tokens per step
  topP: 0.9,               // Nucleus sampling
  presencePenalty: 0.5,    // Penalize repetition
  frequencyPenalty: 0.5    // Penalize frequency
});
```

### Tool Control

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    tool1: { ... },
    tool2: { ... },
    tool3: { ... }
  },
  
  // Only allow specific tools
  activeTools: ['tool1', 'tool2'],
  
  // Control tool selection
  toolChoice: 'auto' // or 'required', 'none', { type: 'tool', toolName: 'tool1' }
});
```

## Error Handling

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    riskyOperation: {
      description: 'Perform risky operation',
      parameters: z.object({ input: z.string() }),
      execute: async ({ input }) => {
        try {
          return await performOperation(input);
        } catch (error) {
          return {
            error: true,
            message: error.message,
            suggestion: 'Try with different input'
          };
        }
      }
    }
  }
});
```

## Type Safety

```typescript
import { InferAgentUIMessage } from '@ai-sdk/agent';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { ... }
});

// Get properly typed messages
type Message = InferAgentUIMessage<typeof agent>;

const messages: Message[] = [
  { role: 'user', content: 'Hello' }
];

await agent.generate({ messages });
```

## Next Steps

- **[README.md](./README.md)** - Complete documentation
- **[EXAMPLES.md](./EXAMPLES.md)** - Real-world examples
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design
- **[API.md](./API.md)** - Full API reference

## Common Issues

### Agent loops indefinitely

**Solution:** Set stop conditions

```typescript
import { stepCountIs } from '@ai-sdk/agent';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  stopWhen: stepCountIs(10)
});
```

### High token usage

**Solution:** Limit tokens per step

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  maxOutputTokens: 500
});
```

### Tool not being called

**Solution:** Improve tool description

```typescript
tools: {
  myTool: {
    description: 'Use this tool when the user asks about X. It does Y and returns Z.',
    parameters: z.object({
      param: z.string().describe('Detailed parameter description')
    }),
    execute: async ({ param }) => { ... }
  }
}
```

## Environment Setup

### OpenAI

```bash
export OPENAI_API_KEY="your-api-key"
```

```typescript
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4')
});
```

### Anthropic

```bash
export ANTHROPIC_API_KEY="your-api-key"
```

```typescript
import { anthropic } from '@ai-sdk/anthropic';

const agent = new ToolLoopAgent({
  model: anthropic('claude-3-opus-20240229')
});
```

### Other Providers

The agent system works with any provider that implements the `LanguageModel` interface:

```typescript
import { yourProvider } from '@ai-sdk/your-provider';

const agent = new ToolLoopAgent({
  model: yourProvider('model-name')
});
```

## Tips

1. **Start Simple**: Begin with no tools, then add them incrementally
2. **Use Streaming**: For better UX, use `stream()` instead of `generate()`
3. **Monitor Costs**: Use `onFinish` callback to track token usage
4. **Set Limits**: Always set `stopWhen` to prevent infinite loops
5. **Test Tools**: Test tool execution independently before integrating
6. **Clear Descriptions**: Write clear tool descriptions to help the model
7. **Handle Errors**: Return structured errors from tools, don't throw
8. **Type Everything**: Use TypeScript for better development experience

## Support

- **Documentation**: See [README.md](./README.md)
- **Examples**: See [EXAMPLES.md](./EXAMPLES.md)
- **Issues**: Report bugs on GitHub
- **Community**: Join our Discord server

Happy building! 🚀
