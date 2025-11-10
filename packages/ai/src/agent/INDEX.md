# Agent Module Documentation Index

Welcome to the Agent module documentation! This index will help you find the information you need.

## 📚 Documentation Files

### [README.md](./README.md)
**Complete API Reference and Usage Guide**

The main documentation file covering:
- Overview of the Agent module
- Core concepts (Agent, Tool Loop, UI Message Stream)
- Complete API reference for all types and functions
- Usage examples for common scenarios
- Best practices and migration guide

**Start here if you want**: Comprehensive API documentation and detailed examples.

---

### [QUICKSTART.md](./QUICKSTART.md)
**Get Started in Minutes**

A practical guide to get you up and running quickly:
- Installation instructions
- Your first agent in 3 steps
- Common use cases (weather, data analysis, customer support)
- Framework integration (Next.js, Express, Fastify)
- Troubleshooting common issues

**Start here if you want**: To build your first agent quickly with copy-paste examples.

---

### [ARCHITECTURE.md](./ARCHITECTURE.md)
**Design and Implementation Details**

Deep dive into the architecture:
- Design principles and patterns
- Architecture diagrams
- Core components breakdown
- Data flow explanations
- Extension points and customization
- Performance considerations

**Start here if you want**: To understand how the agent module works internally or extend it.

---

## 🎯 Quick Navigation

### I want to...

#### Build My First Agent
→ Start with [QUICKSTART.md](./QUICKSTART.md) - Step 1

#### Understand the API
→ Read [README.md](./README.md) - API Reference section

#### Add Tools to My Agent
→ See [QUICKSTART.md](./QUICKSTART.md) - Step 2

#### Stream Agent Responses
→ Check [README.md](./README.md) - Streaming Agent Response example

#### Integrate with Next.js
→ Look at [QUICKSTART.md](./QUICKSTART.md) - Next.js App Router section

#### Understand How It Works
→ Read [ARCHITECTURE.md](./ARCHITECTURE.md) - Core Components section

#### Optimize Performance
→ See [ARCHITECTURE.md](./ARCHITECTURE.md) - Performance Considerations

#### Handle Errors
→ Check [ARCHITECTURE.md](./ARCHITECTURE.md) - Error Handling section

#### Extend the Agent
→ Read [ARCHITECTURE.md](./ARCHITECTURE.md) - Extension Points section

#### Troubleshoot Issues
→ See [QUICKSTART.md](./QUICKSTART.md) - Troubleshooting section

---

## 📖 Learning Path

### Beginner Path
1. **[QUICKSTART.md](./QUICKSTART.md)** - Your First Agent
2. **[QUICKSTART.md](./QUICKSTART.md)** - Add Tools
3. **[QUICKSTART.md](./QUICKSTART.md)** - Stream Responses
4. **[README.md](./README.md)** - Basic Agent with Tools example

### Intermediate Path
1. **[README.md](./README.md)** - Complete API Reference
2. **[README.md](./README.md)** - Agent Settings
3. **[README.md](./README.md)** - UI Stream Functions
4. **[QUICKSTART.md](./QUICKSTART.md)** - Framework Integration

### Advanced Path
1. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Design Principles
2. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Extension Points
3. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Performance Considerations
4. **[README.md](./README.md)** - Custom Agent Implementation

---

## 🔍 API Quick Reference

### Core Types

```typescript
// Agent Interface
interface Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  readonly version: 'agent-v1';
  readonly id: string | undefined;
  readonly tools: TOOLS;
  generate(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<GenerateTextResult<TOOLS, OUTPUT>>;
  stream(options: AgentCallParameters<CALL_OPTIONS>): PromiseLike<StreamTextResult<TOOLS, OUTPUT>>;
}

// Tool Loop Agent
class ToolLoopAgent<CALL_OPTIONS, TOOLS, OUTPUT> implements Agent<CALL_OPTIONS, TOOLS, OUTPUT> {
  constructor(settings: ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT>);
}

// Settings
type ToolLoopAgentSettings<CALL_OPTIONS, TOOLS, OUTPUT> = {
  model: LanguageModel;
  id?: string;
  instructions?: string;
  tools?: TOOLS;
  toolChoice?: ToolChoice<TOOLS>;
  stopWhen?: StopCondition<TOOLS> | Array<StopCondition<TOOLS>>;
  onStepFinish?: ToolLoopAgentOnStepFinishCallback<TOOLS>;
  onFinish?: ToolLoopAgentOnFinishCallback<TOOLS>;
  // ... and more
};
```

**Full details**: [README.md](./README.md) - API Reference

---

### UI Stream Functions

```typescript
// Create UI stream
createAgentUIStream({ agent, messages, options? })

// Create UI stream response (Web API)
createAgentUIStreamResponse({ agent, messages, options?, headers?, status? })

// Pipe to Node.js response
pipeAgentUIStreamToResponse({ response, agent, messages, options? })
```

**Full details**: [README.md](./README.md) - UI Stream Functions

---

### Type Utilities

```typescript
// Infer agent tools
type InferAgentTools<AGENT>

// Infer agent UI message type
type InferAgentUIMessage<AGENT>
```

**Full details**: [README.md](./README.md) - Type Utilities

---

## 💡 Common Patterns

### Basic Agent
```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  instructions: 'You are a helpful assistant.',
});

const result = await agent.generate({ prompt: 'Hello!' });
```

### Agent with Tools
```typescript
const agent = new ToolLoopAgent({
  model: openai('gpt-4'),
  tools: {
    getWeather: {
      description: 'Get weather for a location',
      parameters: z.object({ location: z.string() }),
      execute: async ({ location }) => ({ temp: 72 }),
    },
  },
});
```

### Streaming Agent
```typescript
const result = await agent.stream({ prompt: 'Tell me a story' });
for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Next.js Integration
```typescript
export async function POST(req: Request) {
  const { messages } = await req.json();
  return createAgentUIStreamResponse({ agent, messages });
}
```

**More examples**: [QUICKSTART.md](./QUICKSTART.md) - Common Use Cases

---

## 🏗️ Architecture Overview

```
User Code
    ↓
Agent Interface (agent.ts)
    ↓
ToolLoopAgent (tool-loop-agent.ts)
    ↓
generateText / streamText
    ↓
Language Model
    ↓
Tool Execution Loop
    ↓
Results
```

**Full diagram**: [ARCHITECTURE.md](./ARCHITECTURE.md) - Architecture Diagram

---

## 🎓 Key Concepts

### Agent
An interface that receives prompts and generates outputs with tool calls and structured data.

### Tool Loop
A pattern where the agent calls the LLM, executes tools, and repeats until a stop condition is met.

### UI Message Stream
A stream of messages formatted for UI frameworks to display agent progress in real-time.

### Stop Condition
A condition that determines when the agent should stop executing (e.g., step count, tool call count).

**Detailed explanations**: [README.md](./README.md) - Core Concepts

---

## 🔧 Configuration Options

### Essential Settings
- `model` - The language model to use
- `tools` - Tools the agent can call
- `instructions` - System instructions

### Control Settings
- `stopWhen` - When to stop the loop (default: 20 steps)
- `toolChoice` - Tool selection strategy
- `activeTools` - Limit available tools

### Callbacks
- `onStepFinish` - Called after each step
- `onFinish` - Called when complete

**Complete list**: [README.md](./README.md) - Agent Settings

---

## 🐛 Troubleshooting

### Common Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| Agent not using tools | Improve descriptions, use `toolChoice: 'required'` | [QUICKSTART.md](./QUICKSTART.md) - Troubleshooting |
| Infinite loops | Lower `stopWhen` limit, check tool returns | [QUICKSTART.md](./QUICKSTART.md) - Troubleshooting |
| High token usage | Set `maxOutputTokens`, use cheaper model | [QUICKSTART.md](./QUICKSTART.md) - Troubleshooting |
| Streaming issues | Check async iteration, handle backpressure | [QUICKSTART.md](./QUICKSTART.md) - Troubleshooting |

---

## 📦 Module Structure

```
agent/
├── agent.ts                              # Agent interface definition
├── tool-loop-agent.ts                    # ToolLoopAgent implementation
├── tool-loop-agent-settings.ts           # Settings type
├── tool-loop-agent-on-finish-callback.ts # Finish callback type
├── tool-loop-agent-on-step-finish-callback.ts # Step callback type
├── create-agent-ui-stream.ts             # Create UI stream
├── create-agent-ui-stream-response.ts    # Create UI stream response
├── pipe-agent-ui-stream-to-response.ts   # Pipe to Node.js response
├── infer-agent-tools.ts                  # Type utility
├── infer-agent-ui-message.ts             # Type utility
├── index.ts                              # Public exports
├── README.md                             # API documentation
├── QUICKSTART.md                         # Quick start guide
├── ARCHITECTURE.md                       # Architecture details
└── INDEX.md                              # This file
```

---

## 🔗 External Resources

- **Official Documentation**: https://ai-sdk.dev/docs
- **GitHub Repository**: https://github.com/vercel/ai
- **Example Projects**: https://github.com/vercel/ai/tree/main/examples
- **Discord Community**: https://discord.gg/vercel
- **Issue Tracker**: https://github.com/vercel/ai/issues

---

## 📝 Contributing

Found an issue or want to improve the documentation?

1. Check the [GitHub repository](https://github.com/vercel/ai)
2. Read the [Contributing Guide](../../../../CONTRIBUTING.md)
3. Open an issue or pull request

---

## 📄 License

Apache-2.0

---

## 🆘 Need Help?

1. **Check the docs**: Start with [QUICKSTART.md](./QUICKSTART.md) or [README.md](./README.md)
2. **Search examples**: Look in the [examples directory](../../../examples/)
3. **Ask the community**: Join [Discord](https://discord.gg/vercel)
4. **Report bugs**: Open an [issue](https://github.com/vercel/ai/issues)

---

**Last Updated**: November 2025  
**Version**: 6.0.0-beta.94
