# Agent Module Examples

Practical examples and use cases for the Agent module in the Vercel AI SDK.

## Table of Contents

- [Basic Examples](#basic-examples)
- [Tool Usage](#tool-usage)
- [Streaming](#streaming)
- [Callbacks and Monitoring](#callbacks-and-monitoring)
- [Structured Output](#structured-output)
- [Advanced Patterns](#advanced-patterns)
- [Framework Integration](#framework-integration)
- [Real-World Use Cases](#real-world-use-cases)

## Basic Examples

### Simple Agent

The most basic agent setup:

```typescript
import { ToolLoopAgent } from 'ai';
import { openai } from '@ai-sdk/openai';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
});

const result = await agent.generate({
  prompt: 'What is the capital of France?',
});

console.log(result.text); // "The capital of France is Paris."
```

### Agent with ID

Useful for logging and telemetry:

```typescript
const agent = new ToolLoopAgent({
  id: 'customer-support-agent-v1',
  model: openai('gpt-4'),
  instructions: 'You are a customer support agent.',
});

console.log(agent.id); // "customer-support-agent-v1"
```

## Tool Usage

### Single Tool

```typescript
import { z } from 'zod';

const weatherAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a weather assistant.',
  tools: {
    getWeather: {
      description: 'Get the current weather for a location',
      parameters: z.object({
        location: z.string().describe('The city name'),
        unit: z.enum(['celsius', 'fahrenheit']).optional(),
      }),
      execute: async ({ location, unit = 'celsius' }) => {
        // Call weather API
        const response = await fetch(
          `https://api.weather.com/v1/current?location=${location}&unit=${unit}`
        );
        const data = await response.json();
        return {
          temperature: data.temp,
          condition: data.condition,
          humidity: data.humidity,
        };
      },
    },
  },
});

const result = await weatherAgent.generate({
  prompt: 'What is the weather in Tokyo?',
});

console.log(result.text);
console.log(result.toolCalls); // Array of tool calls made
console.log(result.toolResults); // Array of tool results
```

### Multiple Tools

```typescript
const assistantAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get weather information',
      parameters: z.object({ location: z.string() }),
      execute: async ({ location }) => {
        // Implementation
        return { temp: 72, condition: 'sunny' };
      },
    },
    searchWeb: {
      description: 'Search the web for information',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        // Implementation
        return { results: ['result1', 'result2'] };
      },
    },
    calculateMath: {
      description: 'Perform mathematical calculations',
      parameters: z.object({ expression: z.string() }),
      execute: async ({ expression }) => {
        // Implementation
        return { result: eval(expression) };
      },
    },
  },
});

const result = await assistantAgent.generate({
  prompt: 'What is the weather in Paris and what is 15 * 23?',
});

// Agent will call both getWeather and calculateMath tools
```

### Tool with Context

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getUserData: {
      description: 'Get user data from database',
      parameters: z.object({ userId: z.string() }),
      execute: async ({ userId }, { context }) => {
        // Access context passed to the agent
        const db = context.database;
        const user = await db.users.findById(userId);
        return user;
      },
    },
  },
  experimental_context: {
    database: myDatabase,
    apiKey: process.env.API_KEY,
  },
});
```

### Tool Requiring Approval

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    sendEmail: {
      description: 'Send an email',
      parameters: z.object({
        to: z.string().email(),
        subject: z.string(),
        body: z.string(),
      }),
      // No execute function - requires approval
    },
  },
});

const result = await agent.generate({
  prompt: 'Send an email to john@example.com about the meeting',
});

// Check if approval is needed
if (result.toolCalls?.some(call => !call.result)) {
  console.log('Tool calls requiring approval:', result.toolCalls);
  // Present to user for approval
}
```

### Active Tools

Limit which tools are available:

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    weather: weatherTool,
    calendar: calendarTool,
    email: emailTool,
    database: databaseTool,
  },
  // Only enable weather and calendar
  activeTools: ['weather', 'calendar'],
});

// Or dynamically in prepareCall
const dynamicAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: allTools,
  prepareCall: async (options) => {
    // Determine which tools to enable based on user role
    const user = await getUser(options.options.userId);
    const activeTools = user.role === 'admin' 
      ? Object.keys(allTools)
      : ['weather', 'calendar'];
    
    return {
      ...options,
      activeTools,
    };
  },
});
```

## Streaming

### Basic Streaming

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a creative writer.',
});

const result = await agent.stream({
  prompt: 'Write a short story about a robot',
});

// Stream text chunks
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Full Stream with Events

```typescript
const result = await agent.stream({
  prompt: 'Analyze this data and provide insights',
});

// Stream all events (text, tool calls, etc.)
for await (const event of result.fullStream) {
  switch (event.type) {
    case 'text-delta':
      process.stdout.write(event.textDelta);
      break;
    case 'tool-call':
      console.log('Tool called:', event.toolName);
      break;
    case 'tool-result':
      console.log('Tool result:', event.result);
      break;
    case 'finish':
      console.log('Finished:', event.finishReason);
      break;
  }
}
```

### UI Message Stream

```typescript
import { createAgentUIStream } from 'ai';

const stream = await createAgentUIStream({
  agent: myAgent,
  messages: [
    { role: 'user', content: 'Hello!' },
  ],
});

for await (const message of stream) {
  console.log(message);
}
```

## Callbacks and Monitoring

### Step Monitoring

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onStepFinish: async (step) => {
    console.log(`\n--- Step ${step.stepType} ---`);
    console.log('Text:', step.text);
    console.log('Tool calls:', step.toolCalls?.length ?? 0);
    console.log('Tokens:', step.usage?.totalTokens);
    console.log('Finish reason:', step.finishReason);
  },
});
```

### Completion Tracking

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onFinish: async (event) => {
    console.log('\n=== Agent Completed ===');
    console.log('Total steps:', event.steps.length);
    console.log('Total tokens:', event.totalUsage.totalTokens);
    console.log('Total cost:', calculateCost(event.totalUsage));
    console.log('Final text:', event.text);
    
    // Store in database
    await db.agentRuns.create({
      agentId: agent.id,
      steps: event.steps.length,
      usage: event.totalUsage,
      result: event.text,
      timestamp: new Date(),
    });
  },
});
```

### Analytics Integration

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  onStepFinish: async (step) => {
    await analytics.track('agent_step', {
      agentId: agent.id,
      stepType: step.stepType,
      toolCallCount: step.toolCalls?.length ?? 0,
      tokens: step.usage?.totalTokens,
    });
  },
  onFinish: async (event) => {
    await analytics.track('agent_completion', {
      agentId: agent.id,
      steps: event.steps.length,
      totalTokens: event.totalUsage.totalTokens,
      duration: event.steps.reduce((sum, s) => sum + (s.duration ?? 0), 0),
    });
  },
});
```

### Error Handling

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    riskyOperation: {
      description: 'Perform a risky operation',
      parameters: z.object({ data: z.string() }),
      execute: async ({ data }) => {
        try {
          const result = await performRiskyOperation(data);
          return { success: true, result };
        } catch (error) {
          console.error('Tool execution failed:', error);
          return { 
            success: false, 
            error: error.message,
          };
        }
      },
    },
  },
  onStepFinish: async (step) => {
    // Check for tool errors
    if (step.toolResults) {
      for (const result of step.toolResults) {
        if (result.result?.success === false) {
          await logger.error('Tool failed', {
            toolName: result.toolName,
            error: result.result.error,
          });
        }
      }
    }
  },
});
```

## Structured Output

### Basic Structured Output

```typescript
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  output: z.object({
    summary: z.string(),
    keyPoints: z.array(z.string()),
    sentiment: z.enum(['positive', 'negative', 'neutral']),
  }),
});

const result = await agent.generate({
  prompt: 'Analyze this product review: "Great product, fast shipping!"',
});

console.log(result.output);
// {
//   summary: "Positive review highlighting product quality and delivery speed",
//   keyPoints: ["Great product", "Fast shipping"],
//   sentiment: "positive"
// }
```

### Complex Structured Output

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  output: z.object({
    analysis: z.object({
      summary: z.string(),
      confidence: z.number().min(0).max(1),
      categories: z.array(z.string()),
    }),
    recommendations: z.array(z.object({
      title: z.string(),
      description: z.string(),
      priority: z.enum(['low', 'medium', 'high']),
    })),
    metadata: z.object({
      processedAt: z.string(),
      dataPoints: z.number(),
    }),
  }),
});

const result = await agent.generate({
  prompt: 'Analyze this dataset and provide recommendations',
});

console.log(result.output.analysis.summary);
console.log(result.output.recommendations);
```

## Advanced Patterns

### Stop Conditions

```typescript
import { stepCountIs, toolCallCountIs } from 'ai';

// Stop after 10 steps
const agent1 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: stepCountIs(10),
});

// Stop after 5 tool calls
const agent2 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: toolCallCountIs(5),
});

// Multiple conditions (any can trigger)
const agent3 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: [
    stepCountIs(15),
    toolCallCountIs(10),
  ],
});

// Custom condition
const agent4 = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  stopWhen: (result) => {
    // Stop if the agent says it's done
    return result.text.toLowerCase().includes('task completed');
  },
});
```

### Dynamic Configuration

```typescript
type CallOptions = {
  userId: string;
  context: 'work' | 'personal';
  priority: 'low' | 'high';
};

const agent = new ToolLoopAgent<CallOptions, typeof tools>({
  model: openai('gpt-4'),
  tools,
  callOptionsSchema: z.object({
    userId: z.string(),
    context: z.enum(['work', 'personal']),
    priority: z.enum(['low', 'high']),
  }),
  prepareCall: async (options) => {
    // Fetch user data
    const user = await fetchUser(options.options.userId);
    
    // Customize based on context
    const instructions = options.options.context === 'work'
      ? 'You are a professional assistant. Be formal and concise.'
      : 'You are a friendly assistant. Be casual and helpful.';
    
    // Adjust model parameters based on priority
    const temperature = options.options.priority === 'high' ? 0.3 : 0.7;
    
    return {
      ...options,
      instructions: `${instructions}\n\nUser: ${user.name}\nPreferences: ${user.preferences}`,
      temperature,
      activeTools: user.allowedTools,
    };
  },
});

// Use with custom options
const result = await agent.generate({
  prompt: 'Help me with this task',
  options: {
    userId: '123',
    context: 'work',
    priority: 'high',
  },
});
```

### Multi-Step Reasoning

```typescript
const researchAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `
    You are a research assistant. When given a question:
    1. Break it down into sub-questions
    2. Use tools to gather information
    3. Synthesize the information
    4. Provide a comprehensive answer
  `,
  tools: {
    searchWeb: searchTool,
    readArticle: articleTool,
    queryDatabase: databaseTool,
  },
  stopWhen: stepCountIs(20),
  onStepFinish: async (step) => {
    console.log(`Step ${step.stepType}:`);
    if (step.toolCalls) {
      step.toolCalls.forEach(call => {
        console.log(`  - Called ${call.toolName}`);
      });
    }
  },
});

const result = await researchAgent.generate({
  prompt: 'What are the latest developments in quantum computing?',
});
```

### Tool Call Repair

```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: myTools,
  experimental_repairToolCall: async ({ toolCall, tools, error }) => {
    console.log(`Repairing tool call: ${toolCall.toolName}`);
    console.log(`Error: ${error.message}`);
    
    // Try to fix common issues
    const tool = tools[toolCall.toolName];
    const schema = tool.parameters;
    
    // Add missing required fields with defaults
    const repairedArgs = { ...toolCall.args };
    
    if (schema instanceof z.ZodObject) {
      const shape = schema.shape;
      for (const [key, fieldSchema] of Object.entries(shape)) {
        if (!(key in repairedArgs)) {
          // Add default value
          if (fieldSchema instanceof z.ZodString) {
            repairedArgs[key] = '';
          } else if (fieldSchema instanceof z.ZodNumber) {
            repairedArgs[key] = 0;
          }
        }
      }
    }
    
    return {
      ...toolCall,
      args: repairedArgs,
    };
  },
});
```

## Framework Integration

### Next.js App Router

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

### Next.js Pages Router

```typescript
// pages/api/chat.ts
import { pipeAgentUIStreamToResponse } from 'ai';
import { myAgent } from '@/lib/agent';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { messages } = req.body;
  
  await pipeAgentUIStreamToResponse({
    response: res,
    agent: myAgent,
    messages,
  });
}
```

### Express.js

```typescript
import express from 'express';
import { pipeAgentUIStreamToResponse } from 'ai';
import { myAgent } from './agent';

const app = express();
app.use(express.json());

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  
  await pipeAgentUIStreamToResponse({
    response: res,
    agent: myAgent,
    messages,
  });
});

app.listen(3000);
```

### React Client

```typescript
'use client';

import { useChat } from 'ai/react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat',
  });

  return (
    <div>
      <div>
        {messages.map(message => (
          <div key={message.id}>
            <strong>{message.role}:</strong> {message.content}
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
```

## Real-World Use Cases

### Customer Support Agent

```typescript
const supportAgent = new ToolLoopAgent({
  id: 'customer-support-v1',
  model: openai('gpt-4'),
  instructions: `
    You are a customer support agent for TechCorp.
    - Always be polite and professional
    - Use tools to look up customer information and order status
    - Escalate to human agent if the issue is complex
    - Provide clear, step-by-step solutions
  `,
  tools: {
    getCustomerInfo: {
      description: 'Get customer information by email',
      parameters: z.object({ email: z.string().email() }),
      execute: async ({ email }) => {
        const customer = await db.customers.findByEmail(email);
        return customer;
      },
    },
    getOrderStatus: {
      description: 'Get order status by order ID',
      parameters: z.object({ orderId: z.string() }),
      execute: async ({ orderId }) => {
        const order = await db.orders.findById(orderId);
        return order;
      },
    },
    createTicket: {
      description: 'Create a support ticket for complex issues',
      parameters: z.object({
        customerId: z.string(),
        issue: z.string(),
        priority: z.enum(['low', 'medium', 'high']),
      }),
      execute: async ({ customerId, issue, priority }) => {
        const ticket = await db.tickets.create({
          customerId,
          issue,
          priority,
        });
        return ticket;
      },
    },
  },
  onFinish: async (event) => {
    // Log support interaction
    await db.supportLogs.create({
      steps: event.steps.length,
      toolsUsed: event.steps.flatMap(s => s.toolCalls ?? []).map(c => c.toolName),
      resolution: event.text,
      timestamp: new Date(),
    });
  },
});
```

### Data Analysis Agent

```typescript
const analysisAgent = new ToolLoopAgent({
  id: 'data-analyst-v1',
  model: openai('gpt-4'),
  instructions: `
    You are a data analysis expert.
    - Use tools to query and analyze data
    - Provide clear insights and visualizations
    - Always include confidence levels in your analysis
  `,
  tools: {
    queryDatabase: {
      description: 'Execute SQL query on the database',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        const results = await db.query(query);
        return results;
      },
    },
    calculateStatistics: {
      description: 'Calculate statistical measures',
      parameters: z.object({
        data: z.array(z.number()),
        measures: z.array(z.enum(['mean', 'median', 'stddev'])),
      }),
      execute: async ({ data, measures }) => {
        const stats = {};
        if (measures.includes('mean')) {
          stats.mean = data.reduce((a, b) => a + b) / data.length;
        }
        // ... other calculations
        return stats;
      },
    },
  },
  output: z.object({
    insights: z.array(z.string()),
    recommendations: z.array(z.string()),
    confidence: z.number().min(0).max(1),
  }),
});
```

### Content Generation Agent

```typescript
const contentAgent = new ToolLoopAgent({
  id: 'content-writer-v1',
  model: openai('gpt-4'),
  instructions: `
    You are a professional content writer.
    - Research topics thoroughly before writing
    - Use SEO best practices
    - Maintain consistent tone and style
  `,
  tools: {
    researchTopic: {
      description: 'Research a topic online',
      parameters: z.object({ topic: z.string() }),
      execute: async ({ topic }) => {
        const results = await searchEngine.search(topic);
        return results;
      },
    },
    checkSEO: {
      description: 'Check SEO score of content',
      parameters: z.object({ content: z.string() }),
      execute: async ({ content }) => {
        const score = await seoAnalyzer.analyze(content);
        return score;
      },
    },
  },
  output: z.object({
    title: z.string(),
    content: z.string(),
    keywords: z.array(z.string()),
    seoScore: z.number(),
  }),
  temperature: 0.8, // More creative
});
```

### Code Review Agent

```typescript
const codeReviewAgent = new ToolLoopAgent({
  id: 'code-reviewer-v1',
  model: openai('gpt-4'),
  instructions: `
    You are an expert code reviewer.
    - Check for bugs, security issues, and performance problems
    - Suggest improvements and best practices
    - Be constructive and educational
  `,
  tools: {
    analyzeCode: {
      description: 'Analyze code for issues',
      parameters: z.object({
        code: z.string(),
        language: z.string(),
      }),
      execute: async ({ code, language }) => {
        const analysis = await staticAnalyzer.analyze(code, language);
        return analysis;
      },
    },
    checkSecurity: {
      description: 'Check for security vulnerabilities',
      parameters: z.object({ code: z.string() }),
      execute: async ({ code }) => {
        const vulnerabilities = await securityScanner.scan(code);
        return vulnerabilities;
      },
    },
  },
  output: z.object({
    issues: z.array(z.object({
      type: z.enum(['bug', 'security', 'performance', 'style']),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      description: z.string(),
      suggestion: z.string(),
      line: z.number().optional(),
    })),
    overallScore: z.number().min(0).max(100),
    summary: z.string(),
  }),
});
```

### Personal Assistant Agent

```typescript
const personalAgent = new ToolLoopAgent({
  id: 'personal-assistant-v1',
  model: openai('gpt-4'),
  instructions: `
    You are a personal assistant.
    - Help with scheduling, reminders, and tasks
    - Be proactive and anticipate needs
    - Maintain privacy and security
  `,
  tools: {
    checkCalendar: {
      description: 'Check calendar for availability',
      parameters: z.object({
        date: z.string(),
        duration: z.number(),
      }),
      execute: async ({ date, duration }) => {
        const availability = await calendar.checkAvailability(date, duration);
        return availability;
      },
    },
    scheduleEvent: {
      description: 'Schedule a calendar event',
      parameters: z.object({
        title: z.string(),
        date: z.string(),
        duration: z.number(),
        attendees: z.array(z.string()).optional(),
      }),
      execute: async ({ title, date, duration, attendees }) => {
        const event = await calendar.createEvent({
          title,
          date,
          duration,
          attendees,
        });
        return event;
      },
    },
    setReminder: {
      description: 'Set a reminder',
      parameters: z.object({
        message: z.string(),
        time: z.string(),
      }),
      execute: async ({ message, time }) => {
        const reminder = await reminders.create({ message, time });
        return reminder;
      },
    },
  },
  prepareCall: async (options) => {
    // Fetch user context
    const user = await getUser(options.options.userId);
    const upcomingEvents = await calendar.getUpcoming(user.id);
    
    return {
      ...options,
      instructions: `
        ${options.instructions}
        
        User: ${user.name}
        Timezone: ${user.timezone}
        Upcoming events: ${upcomingEvents.map(e => e.title).join(', ')}
      `,
    };
  },
});
```

## Testing Examples

### Unit Testing

```typescript
import { describe, it, expect, vi } from 'vitest';
import { ToolLoopAgent } from 'ai';

describe('WeatherAgent', () => {
  it('should call weather tool', async () => {
    const mockExecute = vi.fn().mockResolvedValue({
      temperature: 72,
      condition: 'sunny',
    });
    
    const agent = new ToolLoopAgent({
      model: mockModel,
      tools: {
        getWeather: {
          description: 'Get weather',
          parameters: z.object({ location: z.string() }),
          execute: mockExecute,
        },
      },
    });
    
    await agent.generate({
      prompt: 'What is the weather in NYC?',
    });
    
    expect(mockExecute).toHaveBeenCalledWith(
      expect.objectContaining({ location: 'NYC' })
    );
  });
});
```

### Integration Testing

```typescript
describe('Agent Integration', () => {
  it('should complete multi-step task', async () => {
    const agent = new ToolLoopAgent({
      model: openai('gpt-4'),
      tools: realTools,
    });
    
    const result = await agent.generate({
      prompt: 'Find the weather in Tokyo and schedule a meeting',
    });
    
    expect(result.toolCalls).toHaveLength(2);
    expect(result.toolCalls[0].toolName).toBe('getWeather');
    expect(result.toolCalls[1].toolName).toBe('scheduleEvent');
  });
});
```

## See Also

- [README.md](./README.md) - Module overview
- [API.md](./API.md) - Complete API reference
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Internal architecture
