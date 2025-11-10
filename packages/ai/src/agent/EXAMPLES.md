# Agent Examples

This document provides comprehensive, real-world examples of using the AI SDK agent system.

## Table of Contents

- [Basic Examples](#basic-examples)
- [Web Framework Integration](#web-framework-integration)
- [Advanced Patterns](#advanced-patterns)
- [Production Use Cases](#production-use-cases)
- [Testing](#testing)

## Basic Examples

### Simple Q&A Agent

A basic agent that answers questions without tools:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

const qaAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant that provides clear, concise answers.'
});

const result = await qaAgent.generate({
  prompt: 'What is the capital of France?'
});

console.log(result.text); // "The capital of France is Paris."
```

### Calculator Agent

An agent with a single tool for calculations:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const calculatorAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful calculator. Use the calculate tool for any math operations.',
  tools: {
    calculate: {
      description: 'Evaluate a mathematical expression',
      parameters: z.object({
        expression: z.string().describe('The mathematical expression to evaluate')
      }),
      execute: async ({ expression }) => {
        try {
          // Note: In production, use a safe math parser like mathjs
          const result = eval(expression);
          return { result, expression };
        } catch (error) {
          return { error: 'Invalid expression', expression };
        }
      }
    }
  }
});

const result = await calculatorAgent.generate({
  prompt: 'What is 15 * 23 + 47?'
});

console.log(result.text); // "The result is 392."
console.log(result.toolCalls); // [{ toolName: 'calculate', args: { expression: '15 * 23 + 47' } }]
```

### Weather Agent

An agent that fetches weather information:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const weatherAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a weather assistant. Use the getWeather tool to fetch current weather data.',
  tools: {
    getWeather: {
      description: 'Get current weather for a city',
      parameters: z.object({
        city: z.string().describe('The city name'),
        units: z.enum(['celsius', 'fahrenheit']).default('celsius')
      }),
      execute: async ({ city, units }) => {
        // In production, call a real weather API
        const response = await fetch(
          `https://api.weatherapi.com/v1/current.json?key=${process.env.WEATHER_API_KEY}&q=${city}`
        );
        const data = await response.json();
        
        return {
          city: data.location.name,
          temperature: units === 'celsius' ? data.current.temp_c : data.current.temp_f,
          condition: data.current.condition.text,
          humidity: data.current.humidity,
          units
        };
      }
    }
  }
});

const result = await weatherAgent.generate({
  prompt: 'What is the weather like in London?'
});

console.log(result.text);
// "The current weather in London is partly cloudy with a temperature of 15°C and 65% humidity."
```

## Web Framework Integration

### Next.js App Router

Complete example with streaming:

```typescript
// app/api/chat/route.ts
import { createAgentUIStreamResponse, ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
  tools: {
    searchWeb: {
      description: 'Search the web for information',
      parameters: z.object({
        query: z.string()
      }),
      execute: async ({ query }) => {
        // Implement web search
        const results = await searchAPI(query);
        return { results };
      }
    }
  }
});

export async function POST(req: Request) {
  const { messages } = await req.json();

  return createAgentUIStreamResponse({
    agent,
    messages
  });
}
```

Client-side usage:

```typescript
// app/chat/page.tsx
'use client';

import { useChat } from '@ai-sdk/react';

export default function ChatPage() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat'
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

### Express.js

Complete Express server with agent:

```typescript
import express from 'express';
import { pipeAgentUIStreamToResponse, ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const app = express();
app.use(express.json());

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful coding assistant.',
  tools: {
    executeCode: {
      description: 'Execute JavaScript code',
      parameters: z.object({
        code: z.string()
      }),
      execute: async ({ code }) => {
        try {
          // In production, use a sandboxed environment
          const result = eval(code);
          return { success: true, result };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }
    }
  }
});

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  await pipeAgentUIStreamToResponse({
    response: res,
    agent,
    messages
  });
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
```

### Fastify

Fastify integration with agent:

```typescript
import Fastify from 'fastify';
import { pipeAgentUIStreamToResponse, ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

const fastify = Fastify();

const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.'
});

fastify.post('/api/chat', async (request, reply) => {
  const { messages } = request.body;

  await pipeAgentUIStreamToResponse({
    response: reply.raw,
    agent,
    messages
  });
});

fastify.listen({ port: 3000 }, (err) => {
  if (err) throw err;
  console.log('Server running on http://localhost:3000');
});
```

## Advanced Patterns

### Multi-Tool Research Agent

An agent with multiple tools for comprehensive research:

```typescript
import { ToolLoopAgent, stepCountIs, noToolCallsIn } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const researchAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `You are a research assistant. Use the available tools to gather comprehensive information.
    - Start with web search for general information
    - Use document reader for detailed analysis
    - Use calculator for any numerical analysis
    - Synthesize findings into a clear summary`,
  
  tools: {
    searchWeb: {
      description: 'Search the web for information',
      parameters: z.object({
        query: z.string(),
        numResults: z.number().default(5)
      }),
      execute: async ({ query, numResults }) => {
        const results = await webSearchAPI(query, numResults);
        return { results };
      }
    },
    
    readDocument: {
      description: 'Read and analyze a document from a URL',
      parameters: z.object({
        url: z.string().url()
      }),
      execute: async ({ url }) => {
        const response = await fetch(url);
        const text = await response.text();
        return { content: text.slice(0, 5000) }; // Limit content
      }
    },
    
    calculate: {
      description: 'Perform calculations',
      parameters: z.object({
        expression: z.string()
      }),
      execute: async ({ expression }) => {
        const result = evaluateMath(expression);
        return { result };
      }
    }
  },
  
  // Stop after 15 steps or if no tools called in last 2 steps
  stopWhen: [stepCountIs(15), noToolCallsIn(2)],
  
  // Monitor progress
  onStepFinish: async (step) => {
    console.log(`Step ${step.stepNumber}: Used ${step.toolCalls.length} tools`);
  },
  
  // Track final metrics
  onFinish: async (result) => {
    console.log(`Research completed in ${result.steps.length} steps`);
    console.log(`Total tokens: ${result.totalUsage.totalTokens}`);
  }
});

const result = await researchAgent.generate({
  prompt: 'Research the economic impact of renewable energy adoption in Europe'
});

console.log(result.text);
```

### Customer Support Agent with Context

An agent that uses context for personalized support:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

// Define context type
type SupportContext = {
  db: DatabaseConnection;
  userId: string;
  userTier: 'free' | 'premium';
};

const supportAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful customer support agent. Use the available tools to assist users.',
  
  // Pass shared context to all tools
  experimental_context: {
    db: databaseConnection,
    userId: 'user-123',
    userTier: 'premium'
  } as SupportContext,
  
  tools: {
    getUserInfo: {
      description: 'Get user account information',
      parameters: z.object({}),
      execute: async (_, context: SupportContext) => {
        const user = await context.db.users.findById(context.userId);
        return {
          name: user.name,
          email: user.email,
          tier: context.userTier,
          accountCreated: user.createdAt
        };
      }
    },
    
    getOrderHistory: {
      description: 'Get user order history',
      parameters: z.object({
        limit: z.number().default(10)
      }),
      execute: async ({ limit }, context: SupportContext) => {
        const orders = await context.db.orders.findByUserId(context.userId, limit);
        return { orders };
      }
    },
    
    createTicket: {
      description: 'Create a support ticket',
      parameters: z.object({
        subject: z.string(),
        description: z.string(),
        priority: z.enum(['low', 'medium', 'high'])
      }),
      execute: async ({ subject, description, priority }, context: SupportContext) => {
        const ticket = await context.db.tickets.create({
          userId: context.userId,
          subject,
          description,
          priority
        });
        return { ticketId: ticket.id, status: 'created' };
      }
    }
  }
});

const result = await supportAgent.generate({
  prompt: 'I need help with my recent order'
});
```

### Adaptive Agent with Dynamic Configuration

An agent that adapts based on user tier:

```typescript
import { ToolLoopAgent, stepCountIs } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

type CallOptions = {
  userTier: 'free' | 'premium' | 'enterprise';
  userId: string;
};

const adaptiveAgent = new ToolLoopAgent<CallOptions>({
  model: openai('gpt-4'),
  
  tools: {
    basicSearch: {
      description: 'Basic search functionality',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        return await basicSearch(query);
      }
    },
    
    advancedSearch: {
      description: 'Advanced search with filters',
      parameters: z.object({
        query: z.string(),
        filters: z.object({
          dateRange: z.string().optional(),
          category: z.string().optional()
        })
      }),
      execute: async ({ query, filters }) => {
        return await advancedSearch(query, filters);
      }
    },
    
    aiAnalysis: {
      description: 'AI-powered analysis',
      parameters: z.object({ data: z.string() }),
      execute: async ({ data }) => {
        return await performAIAnalysis(data);
      }
    }
  },
  
  // Customize behavior based on user tier
  prepareCall: async (options) => {
    const { userTier, userId } = options.options;
    
    // Log usage
    await logUsage(userId, 'agent_call');
    
    // Adjust based on tier
    switch (userTier) {
      case 'free':
        return {
          ...options,
          maxOutputTokens: 500,
          stopWhen: stepCountIs(3),
          activeTools: ['basicSearch'],
          instructions: 'You are a helpful assistant. Keep responses concise.'
        };
      
      case 'premium':
        return {
          ...options,
          maxOutputTokens: 2000,
          stopWhen: stepCountIs(10),
          activeTools: ['basicSearch', 'advancedSearch'],
          instructions: 'You are a helpful assistant with advanced capabilities.'
        };
      
      case 'enterprise':
        return {
          ...options,
          maxOutputTokens: 4000,
          stopWhen: stepCountIs(20),
          activeTools: ['basicSearch', 'advancedSearch', 'aiAnalysis'],
          instructions: 'You are an enterprise-grade assistant with full capabilities.'
        };
    }
  }
});

// Usage
const result = await adaptiveAgent.generate({
  prompt: 'Analyze market trends for Q4',
  options: {
    userTier: 'enterprise',
    userId: 'user-123'
  }
});
```

### Error Recovery Agent

An agent with robust error handling:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const resilientAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `You are a helpful assistant. If a tool fails, acknowledge the error and try an alternative approach.`,
  
  tools: {
    primaryAPI: {
      description: 'Primary API for data retrieval',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        try {
          const response = await fetch(`https://api.primary.com/search?q=${query}`);
          if (!response.ok) throw new Error('API error');
          return await response.json();
        } catch (error) {
          return {
            error: true,
            message: 'Primary API unavailable',
            suggestion: 'Try using the fallback API'
          };
        }
      }
    },
    
    fallbackAPI: {
      description: 'Fallback API for data retrieval',
      parameters: z.object({ query: z.string() }),
      execute: async ({ query }) => {
        try {
          const response = await fetch(`https://api.fallback.com/search?q=${query}`);
          if (!response.ok) throw new Error('API error');
          return await response.json();
        } catch (error) {
          return {
            error: true,
            message: 'Fallback API also unavailable',
            suggestion: 'Use cached data or inform user of service disruption'
          };
        }
      }
    }
  },
  
  onStepFinish: async (step) => {
    // Monitor for errors
    const errors = step.toolResults.filter(r => r.result?.error);
    if (errors.length > 0) {
      console.error(`Step ${step.stepNumber} had ${errors.length} errors`);
      await notifyMonitoring('tool_errors', { step: step.stepNumber, errors });
    }
  }
});
```

## Production Use Cases

### Code Review Agent

An agent that reviews code and provides feedback:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';
import * as fs from 'fs/promises';

const codeReviewAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `You are an expert code reviewer. Analyze code for:
    - Bugs and potential issues
    - Performance problems
    - Security vulnerabilities
    - Code style and best practices
    - Suggestions for improvement`,
  
  tools: {
    readFile: {
      description: 'Read a source code file',
      parameters: z.object({
        path: z.string()
      }),
      execute: async ({ path }) => {
        const content = await fs.readFile(path, 'utf-8');
        return { path, content, lines: content.split('\n').length };
      }
    },
    
    analyzeComplexity: {
      description: 'Analyze code complexity metrics',
      parameters: z.object({
        code: z.string()
      }),
      execute: async ({ code }) => {
        // Use a complexity analysis library
        const metrics = analyzeCodeComplexity(code);
        return metrics;
      }
    },
    
    checkSecurity: {
      description: 'Check for security vulnerabilities',
      parameters: z.object({
        code: z.string()
      }),
      execute: async ({ code }) => {
        // Use a security scanning tool
        const issues = await securityScan(code);
        return { issues };
      }
    }
  },
  
  output: z.object({
    summary: z.string(),
    issues: z.array(z.object({
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      line: z.number().optional(),
      description: z.string(),
      suggestion: z.string()
    })),
    score: z.number().min(0).max(100),
    recommendations: z.array(z.string())
  })
});

const result = await codeReviewAgent.generate({
  prompt: 'Review the file src/auth/login.ts'
});

console.log('Code Review Results:');
console.log('Score:', result.output.score);
console.log('Issues:', result.output.issues);
console.log('Recommendations:', result.output.recommendations);
```

### Data Analysis Agent

An agent for analyzing datasets:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';
import * as fs from 'fs/promises';
import { parse } from 'csv-parse/sync';

const dataAnalysisAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `You are a data analyst. Analyze datasets and provide insights including:
    - Statistical summaries
    - Trends and patterns
    - Anomalies
    - Visualizations recommendations`,
  
  tools: {
    loadCSV: {
      description: 'Load and parse a CSV file',
      parameters: z.object({
        path: z.string()
      }),
      execute: async ({ path }) => {
        const content = await fs.readFile(path, 'utf-8');
        const records = parse(content, { columns: true });
        return {
          rowCount: records.length,
          columns: Object.keys(records[0]),
          sample: records.slice(0, 5)
        };
      }
    },
    
    calculateStats: {
      description: 'Calculate statistical metrics',
      parameters: z.object({
        column: z.string(),
        metric: z.enum(['mean', 'median', 'stddev', 'min', 'max'])
      }),
      execute: async ({ column, metric }) => {
        const data = await loadColumnData(column);
        const result = calculateStatistic(data, metric);
        return { column, metric, value: result };
      }
    },
    
    findCorrelations: {
      description: 'Find correlations between columns',
      parameters: z.object({
        column1: z.string(),
        column2: z.string()
      }),
      execute: async ({ column1, column2 }) => {
        const correlation = await calculateCorrelation(column1, column2);
        return { column1, column2, correlation };
      }
    }
  },
  
  output: z.object({
    summary: z.string(),
    keyFindings: z.array(z.string()),
    statistics: z.record(z.any()),
    recommendations: z.array(z.string())
  })
});

const result = await dataAnalysisAgent.generate({
  prompt: 'Analyze the sales data in data/sales_2024.csv'
});

console.log(result.output);
```

### Content Moderation Agent

An agent for moderating user-generated content:

```typescript
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const moderationAgent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: `You are a content moderator. Analyze content for:
    - Inappropriate language
    - Spam or promotional content
    - Misinformation
    - Harmful content
    Provide clear reasoning for your decisions.`,
  
  tools: {
    checkProfanity: {
      description: 'Check for profanity and inappropriate language',
      parameters: z.object({
        text: z.string()
      }),
      execute: async ({ text }) => {
        const result = await profanityFilter.check(text);
        return {
          hasProfanity: result.isProfane,
          matches: result.matches
        };
      }
    },
    
    detectSpam: {
      description: 'Detect spam patterns',
      parameters: z.object({
        text: z.string()
      }),
      execute: async ({ text }) => {
        const score = await spamDetector.analyze(text);
        return {
          isSpam: score > 0.7,
          confidence: score
        };
      }
    },
    
    verifyFacts: {
      description: 'Verify factual claims',
      parameters: z.object({
        claim: z.string()
      }),
      execute: async ({ claim }) => {
        const result = await factChecker.verify(claim);
        return {
          isVerified: result.verified,
          sources: result.sources
        };
      }
    }
  },
  
  output: z.object({
    decision: z.enum(['approve', 'reject', 'review']),
    confidence: z.number().min(0).max(1),
    reasons: z.array(z.string()),
    suggestedAction: z.string().optional()
  })
});

const result = await moderationAgent.generate({
  prompt: `Moderate this user comment: "${userComment}"`
});

if (result.output.decision === 'reject') {
  await rejectContent(contentId, result.output.reasons);
} else if (result.output.decision === 'review') {
  await flagForHumanReview(contentId, result.output.reasons);
}
```

## Testing

### Unit Testing Agents

```typescript
import { describe, it, expect, vi } from 'vitest';
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

describe('Calculator Agent', () => {
  const mockExecute = vi.fn();
  
  const agent = new ToolLoopAgent({
    model: openai('gpt-4'),
    tools: {
      calculate: {
        description: 'Calculate',
        parameters: z.object({ expression: z.string() }),
        execute: mockExecute
      }
    }
  });
  
  it('should call calculate tool', async () => {
    mockExecute.mockResolvedValue({ result: 42 });
    
    const result = await agent.generate({
      prompt: 'What is 6 * 7?'
    });
    
    expect(mockExecute).toHaveBeenCalledWith(
      expect.objectContaining({ expression: expect.any(String) })
    );
  });
  
  it('should handle tool errors', async () => {
    mockExecute.mockResolvedValue({ error: 'Invalid expression' });
    
    const result = await agent.generate({
      prompt: 'Calculate invalid'
    });
    
    expect(result.text).toContain('error');
  });
});
```

### Integration Testing

```typescript
import { describe, it, expect } from 'vitest';
import { ToolLoopAgent } from '@ai-sdk/agent';
import { openai } from '@ai-sdk/openai';

describe('Weather Agent Integration', () => {
  const agent = new ToolLoopAgent({
    model: openai('gpt-4'),
    tools: {
      getWeather: {
        description: 'Get weather',
        parameters: z.object({ city: z.string() }),
        execute: async ({ city }) => {
          // Use test API or mock
          return { temperature: 20, condition: 'sunny' };
        }
      }
    }
  });
  
  it('should fetch and report weather', async () => {
    const result = await agent.generate({
      prompt: 'What is the weather in London?'
    });
    
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].toolName).toBe('getWeather');
    expect(result.text).toContain('20');
    expect(result.text).toContain('sunny');
  });
});
```

### Testing with Callbacks

```typescript
import { describe, it, expect, vi } from 'vitest';
import { ToolLoopAgent } from '@ai-sdk/agent';

describe('Agent Callbacks', () => {
  it('should call onStepFinish for each step', async () => {
    const onStepFinish = vi.fn();
    
    const agent = new ToolLoopAgent({
      model: openai('gpt-4'),
      tools: { ... },
      onStepFinish
    });
    
    await agent.generate({ prompt: 'Test' });
    
    expect(onStepFinish).toHaveBeenCalled();
    expect(onStepFinish.mock.calls[0][0]).toHaveProperty('stepNumber');
    expect(onStepFinish.mock.calls[0][0]).toHaveProperty('text');
  });
  
  it('should call onFinish with final result', async () => {
    const onFinish = vi.fn();
    
    const agent = new ToolLoopAgent({
      model: openai('gpt-4'),
      tools: { ... },
      onFinish
    });
    
    await agent.generate({ prompt: 'Test' });
    
    expect(onFinish).toHaveBeenCalledOnce();
    expect(onFinish.mock.calls[0][0]).toHaveProperty('steps');
    expect(onFinish.mock.calls[0][0]).toHaveProperty('totalUsage');
  });
});
```

## Best Practices

### 1. Tool Design

- **Single Responsibility**: Each tool should do one thing well
- **Clear Descriptions**: Help the model understand when to use each tool
- **Validation**: Always validate parameters with schemas
- **Error Handling**: Return structured errors, not exceptions

### 2. Performance

- **Limit Tool Complexity**: Keep tool execution fast
- **Use Streaming**: For long responses, use `stream()` instead of `generate()`
- **Set Stop Conditions**: Prevent infinite loops with reasonable limits
- **Cache Results**: Cache expensive operations when appropriate

### 3. Monitoring

- **Use Callbacks**: Implement `onStepFinish` and `onFinish` for observability
- **Track Costs**: Monitor token usage in production
- **Log Errors**: Log tool failures and model errors
- **Measure Latency**: Track response times

### 4. Security

- **Validate Inputs**: Always validate user inputs
- **Sanitize Outputs**: Be careful with tool results
- **Rate Limiting**: Implement rate limits on expensive operations
- **Access Control**: Use `activeTools` to restrict tool access

## Conclusion

These examples demonstrate the flexibility and power of the AI SDK agent system. Start with simple examples and gradually incorporate more advanced patterns as your needs grow.

For more information, see:
- [README.md](./README.md) - Main documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture
- [API Documentation](./agent.ts) - Detailed API reference
