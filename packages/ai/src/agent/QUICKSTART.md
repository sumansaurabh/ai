# Agent Quick Start Guide

Get started with AI agents in minutes! This guide will walk you through creating your first agent.

## Installation

```bash
npm install ai @ai-sdk/openai zod
```

## Your First Agent

### Step 1: Create a Simple Agent

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
});

const result = await agent.generate({
  prompt: 'Hello! What can you help me with?',
});

console.log(result.text);
```

### Step 2: Add Tools

Tools allow your agent to perform actions:

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getCurrentTime: {
      description: 'Get the current time',
      parameters: z.object({}),
      execute: async () => {
        return { time: new Date().toISOString() };
      },
    },
    getWeather: {
      description: 'Get the weather for a location',
      parameters: z.object({
        location: z.string().describe('The city name'),
      }),
      execute: async ({ location }) => {
        // In a real app, call a weather API
        return {
          location,
          temperature: 72,
          condition: 'sunny',
        };
      },
    },
  },
  instructions: 'You are a helpful assistant. Use tools when needed.',
});

const result = await agent.generate({
  prompt: 'What time is it and what is the weather in San Francisco?',
});

console.log(result.text);
console.log('Tools used:', result.toolCalls);
```

### Step 3: Stream Responses

Stream responses for real-time feedback:

```typescript
const result = await agent.stream({
  prompt: 'Tell me about the weather in multiple cities',
});

// Stream text as it's generated
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

## Common Use Cases

### 1. Weather Assistant

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const weatherAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get current weather for a location',
      parameters: z.object({
        location: z.string(),
        units: z.enum(['celsius', 'fahrenheit']).default('celsius'),
      }),
      execute: async ({ location, units }) => {
        // Call weather API
        const response = await fetch(
          `https://api.weather.com/v1/current?location=${location}&units=${units}`
        );
        return response.json();
      },
    },
  },
  instructions: 'You are a weather assistant. Always provide temperature and conditions.',
});

const result = await weatherAgent.generate({
  prompt: 'What is the weather in Tokyo?',
});
```

### 2. Data Analysis Agent

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const dataAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    queryDatabase: {
      description: 'Query the database',
      parameters: z.object({
        query: z.string().describe('SQL query to execute'),
      }),
      execute: async ({ query }) => {
        // Execute database query
        const results = await db.query(query);
        return { rows: results };
      },
    },
    calculateStats: {
      description: 'Calculate statistics on data',
      parameters: z.object({
        data: z.array(z.number()),
        metric: z.enum(['mean', 'median', 'stddev']),
      }),
      execute: async ({ data, metric }) => {
        // Calculate statistics
        if (metric === 'mean') {
          return { result: data.reduce((a, b) => a + b) / data.length };
        }
        // ... other metrics
      },
    },
  },
  instructions: 'You are a data analyst. Help users understand their data.',
});
```

### 3. Customer Support Agent

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const supportAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    searchKnowledgeBase: {
      description: 'Search the knowledge base for answers',
      parameters: z.object({
        query: z.string(),
      }),
      execute: async ({ query }) => {
        // Search knowledge base
        const results = await searchKB(query);
        return { articles: results };
      },
    },
    createTicket: {
      description: 'Create a support ticket',
      parameters: z.object({
        title: z.string(),
        description: z.string(),
        priority: z.enum(['low', 'medium', 'high']),
      }),
      execute: async ({ title, description, priority }) => {
        // Create ticket
        const ticket = await createSupportTicket({ title, description, priority });
        return { ticketId: ticket.id };
      },
    },
  },
  instructions: 'You are a customer support agent. Be helpful and professional.',
});
```

## Integration with Web Frameworks

### Next.js App Router

```typescript
// app/api/chat/route.ts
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

```typescript
// app/page.tsx
'use client';

import { useChat } from 'ai/react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat',
  });

  return (
    <div>
      {messages.map(m => (
        <div key={m.id}>
          <strong>{m.role}:</strong> {m.content}
        </div>
      ))}
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
```

### Express.js

```typescript
import express from 'express';
import { ToolLoopAgent, pipeAgentUIStreamToResponse } from 'ai';
import { openai } from '@ai-sdk/openai';

const app = express();
app.use(express.json());

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
});

app.post('/api/chat', async (req, res) => {
  await pipeAgentUIStreamToResponse({
    response: res,
    agent,
    messages: req.body.messages,
  });
});

app.listen(3000);
```

### Fastify

```typescript
import Fastify from 'fastify';
import { ToolLoopAgent, pipeAgentUIStreamToResponse } from 'ai';
import { openai } from '@ai-sdk/openai';

const fastify = Fastify();

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
});

fastify.post('/api/chat', async (request, reply) => {
  await pipeAgentUIStreamToResponse({
    response: reply.raw,
    agent,
    messages: request.body.messages,
  });
});

fastify.listen({ port: 3000 });
```

## Advanced Features

### Callbacks for Monitoring

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  
  onStepFinish: (stepResult) => {
    console.log(`Step ${stepResult.stepNumber} completed`);
    console.log(`Tokens used: ${stepResult.usage.totalTokens}`);
    console.log(`Tools called: ${stepResult.toolCalls?.length || 0}`);
  },
  
  onFinish: (result) => {
    console.log(`Total steps: ${result.steps.length}`);
    console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
  },
});
```

### Custom Stop Conditions

```typescript
import { stepCountIs, toolCallCountIs } from 'ai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  
  // Stop after 10 steps OR 5 tool calls
  stopWhen: [
    stepCountIs(10),
    toolCallCountIs(5),
  ],
});
```

### Structured Output

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  
  output: z.object({
    summary: z.string(),
    locations: z.array(z.object({
      name: z.string(),
      temperature: z.number(),
      condition: z.string(),
    })),
  }),
});

const result = await agent.generate({
  prompt: 'Get weather for SF, NYC, and LA',
});

console.log(result.output);
// {
//   summary: "Here's the weather...",
//   locations: [
//     { name: "San Francisco", temperature: 65, condition: "foggy" },
//     { name: "New York", temperature: 72, condition: "sunny" },
//     { name: "Los Angeles", temperature: 80, condition: "clear" }
//   ]
// }
```

### Dynamic Configuration

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  
  callOptionsSchema: z.object({
    userId: z.string(),
    language: z.string().optional(),
  }),
  
  prepareCall: async (options) => {
    // Fetch user preferences
    const user = await getUser(options.options.userId);
    
    return {
      ...options,
      instructions: `Respond in ${user.language || 'English'}. User's name is ${user.name}.`,
      temperature: user.preferences.creativity,
    };
  },
});

const result = await agent.generate({
  prompt: 'Hello!',
  options: {
    userId: 'user123',
    language: 'Spanish',
  },
});
```

## Best Practices

### 1. Clear Tool Descriptions

```typescript
// ❌ Bad
tools: {
  getThing: {
    description: 'Gets thing',
    // ...
  },
}

// ✅ Good
tools: {
  getWeather: {
    description: 'Get the current weather conditions for a specific location. Returns temperature, conditions, humidity, and wind speed.',
    // ...
  },
}
```

### 2. Validate Tool Parameters

```typescript
// ✅ Good
tools: {
  getWeather: {
    description: 'Get weather for a location',
    parameters: z.object({
      location: z.string()
        .min(1, 'Location cannot be empty')
        .describe('The city name, e.g., "San Francisco"'),
      units: z.enum(['celsius', 'fahrenheit'])
        .default('celsius')
        .describe('Temperature units'),
    }),
    execute: async ({ location, units }) => {
      // Parameters are validated automatically
    },
  },
}
```

### 3. Handle Tool Errors

```typescript
// ✅ Good
tools: {
  fetchData: {
    description: 'Fetch data from API',
    parameters: z.object({ url: z.string() }),
    execute: async ({ url }) => {
      try {
        const response = await fetch(url, { timeout: 5000 });
        if (!response.ok) {
          return { error: `HTTP ${response.status}: ${response.statusText}` };
        }
        return await response.json();
      } catch (error) {
        return { error: `Failed to fetch: ${error.message}` };
      }
    },
  },
}
```

### 4. Set Reasonable Limits

```typescript
// ✅ Good
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  maxOutputTokens: 1000,
  stopWhen: stepCountIs(10),
  temperature: 0.7,
});
```

### 5. Monitor Usage

```typescript
// ✅ Good
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  
  onFinish: (result) => {
    // Log usage for monitoring
    logger.info('Agent completed', {
      steps: result.steps.length,
      totalTokens: result.totalUsage.totalTokens,
      cost: calculateCost(result.totalUsage),
    });
  },
});
```

## Troubleshooting

### Agent Not Using Tools

**Problem**: Agent responds without using available tools.

**Solutions**:
1. Improve tool descriptions
2. Add examples in instructions
3. Use `toolChoice: 'required'` to force tool use
4. Check that tool parameters are clear

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { getWeather: { /* ... */ } },
  toolChoice: 'required', // Force tool use
  instructions: 'Always use the getWeather tool when asked about weather.',
});
```

### Infinite Loops

**Problem**: Agent keeps calling tools without stopping.

**Solutions**:
1. Set a lower `stopWhen` limit
2. Check tool execute functions return proper results
3. Ensure tools don't return errors that cause retries

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: { /* ... */ },
  stopWhen: stepCountIs(5), // Lower limit
});
```

### High Token Usage

**Problem**: Agent uses too many tokens.

**Solutions**:
1. Set `maxOutputTokens` limit
2. Use a cheaper model for intermediate steps
3. Reduce conversation history
4. Optimize tool descriptions

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-3.5-turbo'), // Cheaper model
  tools: { /* ... */ },
  maxOutputTokens: 500,
});
```

### Streaming Issues

**Problem**: Streaming doesn't work or is slow.

**Solutions**:
1. Ensure proper async iteration
2. Check network connectivity
3. Verify streaming is supported by the model
4. Handle backpressure properly

```typescript
// ✅ Good
const result = await agent.stream({ prompt: 'test' });
for await (const chunk of result.textStream) {
  // Process immediately
  process.stdout.write(chunk);
}
```

## Next Steps

- Read the [full API documentation](./README.md)
- Explore [architecture details](./ARCHITECTURE.md)
- Check out [example projects](../../../examples/)
- Join the [Discord community](https://discord.gg/vercel)

## Resources

- **Documentation**: https://ai-sdk.dev/docs
- **GitHub**: https://github.com/vercel/ai
- **Examples**: https://github.com/vercel/ai/tree/main/examples
- **Discord**: https://discord.gg/vercel

## License

Apache-2.0
