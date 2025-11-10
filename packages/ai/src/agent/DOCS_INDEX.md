# Agent Module Documentation Index

Welcome to the Agent module documentation for the Vercel AI SDK. This index will help you navigate through all available documentation.

## 📚 Documentation Files

### [README.md](./README.md)
**Start here!** Comprehensive overview of the Agent module.

**Contents:**
- Overview and core concepts
- Quick start guide
- API reference summary
- Usage examples
- Best practices
- Migration guide

**Best for:** Getting started, understanding the basics, and finding quick examples.

---

### [API.md](./API.md)
Complete API reference with detailed documentation for every type, class, and function.

**Contents:**
- Type definitions with examples
- Class documentation
- Function signatures and parameters
- Return types and values
- Deprecated APIs

**Best for:** Looking up specific API details, understanding type signatures, and finding parameter options.

---

### [ARCHITECTURE.md](./ARCHITECTURE.md)
Internal architecture and design documentation.

**Contents:**
- Module structure
- Core components breakdown
- Data flow diagrams
- Design patterns used
- Extension points
- Performance considerations
- Testing strategy

**Best for:** Understanding how the module works internally, contributing to the codebase, and building custom implementations.

---

### [EXAMPLES.md](./EXAMPLES.md)
Practical examples and real-world use cases.

**Contents:**
- Basic examples
- Tool usage patterns
- Streaming examples
- Callbacks and monitoring
- Structured output examples
- Advanced patterns
- Framework integration (Next.js, Express, React)
- Real-world use cases (customer support, data analysis, etc.)
- Testing examples

**Best for:** Learning by example, finding patterns for specific use cases, and seeing complete implementations.

---

## 🚀 Quick Navigation

### I want to...

#### Get Started
→ Start with [README.md](./README.md) - Overview section

#### Build a Simple Agent
→ [README.md](./README.md) - Usage Examples section
→ [EXAMPLES.md](./EXAMPLES.md) - Basic Examples section

#### Use Tools
→ [EXAMPLES.md](./EXAMPLES.md) - Tool Usage section
→ [API.md](./API.md) - ToolLoopAgentSettings.tools

#### Stream Responses
→ [EXAMPLES.md](./EXAMPLES.md) - Streaming section
→ [API.md](./API.md) - Agent.stream()

#### Monitor Agent Behavior
→ [EXAMPLES.md](./EXAMPLES.md) - Callbacks and Monitoring section
→ [API.md](./API.md) - ToolLoopAgentOnStepFinishCallback

#### Generate Structured Output
→ [EXAMPLES.md](./EXAMPLES.md) - Structured Output section
→ [API.md](./API.md) - ToolLoopAgentSettings.output

#### Integrate with Next.js
→ [EXAMPLES.md](./EXAMPLES.md) - Framework Integration section

#### Understand the Architecture
→ [ARCHITECTURE.md](./ARCHITECTURE.md) - Core Components section

#### Contribute to the Module
→ [ARCHITECTURE.md](./ARCHITECTURE.md) - Extension Points section

#### Find API Details
→ [API.md](./API.md) - Search for the specific type/function

#### See Real-World Examples
→ [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases section

---

## 📖 Learning Path

### Beginner Path

1. **Start**: [README.md](./README.md) - Read Overview and Core Concepts
2. **Practice**: [EXAMPLES.md](./EXAMPLES.md) - Try Basic Examples
3. **Build**: Create your first agent with a simple tool
4. **Learn**: [README.md](./README.md) - Read Best Practices

### Intermediate Path

1. **Review**: [API.md](./API.md) - Study ToolLoopAgentSettings
2. **Explore**: [EXAMPLES.md](./EXAMPLES.md) - Tool Usage and Streaming
3. **Implement**: Build an agent with multiple tools and callbacks
4. **Optimize**: [README.md](./README.md) - Apply Best Practices

### Advanced Path

1. **Deep Dive**: [ARCHITECTURE.md](./ARCHITECTURE.md) - Understand internal design
2. **Master**: [EXAMPLES.md](./EXAMPLES.md) - Study Advanced Patterns
3. **Extend**: [ARCHITECTURE.md](./ARCHITECTURE.md) - Use Extension Points
4. **Contribute**: Build custom implementations or contribute to the SDK

---

## 🔍 Common Topics

### Agent Creation
- [README.md](./README.md) - Usage Examples
- [API.md](./API.md) - ToolLoopAgent constructor
- [EXAMPLES.md](./EXAMPLES.md) - Basic Examples

### Tool Definition
- [README.md](./README.md) - Usage Examples (Basic Agent with Tools)
- [API.md](./API.md) - ToolLoopAgentSettings.tools
- [EXAMPLES.md](./EXAMPLES.md) - Tool Usage section

### Streaming
- [README.md](./README.md) - Usage Examples (Streaming Agent)
- [API.md](./API.md) - Agent.stream(), createAgentUIStream
- [EXAMPLES.md](./EXAMPLES.md) - Streaming section

### Callbacks
- [README.md](./README.md) - Best Practices (Use Callbacks for Monitoring)
- [API.md](./API.md) - ToolLoopAgentOnStepFinishCallback, ToolLoopAgentOnFinishCallback
- [EXAMPLES.md](./EXAMPLES.md) - Callbacks and Monitoring section

### Stop Conditions
- [README.md](./README.md) - Best Practices (Set Appropriate Stop Conditions)
- [API.md](./API.md) - ToolLoopAgentSettings.stopWhen
- [EXAMPLES.md](./EXAMPLES.md) - Advanced Patterns (Stop Conditions)

### Structured Output
- [README.md](./README.md) - Usage Examples (Agent with Structured Output)
- [API.md](./API.md) - ToolLoopAgentSettings.output
- [EXAMPLES.md](./EXAMPLES.md) - Structured Output section

### Framework Integration
- [README.md](./README.md) - Usage Examples (Streaming Agent in Next.js)
- [API.md](./API.md) - createAgentUIStreamResponse, pipeAgentUIStreamToResponse
- [EXAMPLES.md](./EXAMPLES.md) - Framework Integration section

### Type Safety
- [README.md](./README.md) - Best Practices (Use Type Safety)
- [API.md](./API.md) - InferAgentTools, InferAgentUIMessage
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Design Patterns (Type-Level Programming)

---

## 🎯 Use Case Index

### Customer Support
- [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases (Customer Support Agent)

### Data Analysis
- [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases (Data Analysis Agent)

### Content Generation
- [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases (Content Generation Agent)

### Code Review
- [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases (Code Review Agent)

### Personal Assistant
- [EXAMPLES.md](./EXAMPLES.md) - Real-World Use Cases (Personal Assistant Agent)

---

## 🛠️ API Quick Reference

### Core Types
- [Agent](./API.md#agent) - Core agent interface
- [AgentCallParameters](./API.md#agentcallparameters) - Call parameters
- [ToolLoopAgentSettings](./API.md#toolloopagentsettings) - Configuration options

### Classes
- [ToolLoopAgent](./API.md#toolloopagent) - Main agent implementation

### Functions
- [createAgentUIStream](./API.md#createagentuistream) - Create UI message stream
- [createAgentUIStreamResponse](./API.md#createagentuistreamresponse) - Create Response with stream
- [pipeAgentUIStreamToResponse](./API.md#pipeagentuistreamtoresponse) - Pipe to ServerResponse

### Type Utilities
- [InferAgentTools](./API.md#inferagenttools) - Infer tools type
- [InferAgentUIMessage](./API.md#inferagentuimessage) - Infer message type

---

## 📝 Code Examples Quick Links

### Basic
- [Simple Agent](./EXAMPLES.md#simple-agent)
- [Agent with ID](./EXAMPLES.md#agent-with-id)

### Tools
- [Single Tool](./EXAMPLES.md#single-tool)
- [Multiple Tools](./EXAMPLES.md#multiple-tools)
- [Tool with Context](./EXAMPLES.md#tool-with-context)
- [Tool Requiring Approval](./EXAMPLES.md#tool-requiring-approval)

### Streaming
- [Basic Streaming](./EXAMPLES.md#basic-streaming)
- [Full Stream with Events](./EXAMPLES.md#full-stream-with-events)
- [UI Message Stream](./EXAMPLES.md#ui-message-stream)

### Monitoring
- [Step Monitoring](./EXAMPLES.md#step-monitoring)
- [Completion Tracking](./EXAMPLES.md#completion-tracking)
- [Analytics Integration](./EXAMPLES.md#analytics-integration)

### Advanced
- [Stop Conditions](./EXAMPLES.md#stop-conditions)
- [Dynamic Configuration](./EXAMPLES.md#dynamic-configuration)
- [Multi-Step Reasoning](./EXAMPLES.md#multi-step-reasoning)
- [Tool Call Repair](./EXAMPLES.md#tool-call-repair)

### Frameworks
- [Next.js App Router](./EXAMPLES.md#nextjs-app-router)
- [Next.js Pages Router](./EXAMPLES.md#nextjs-pages-router)
- [Express.js](./EXAMPLES.md#expressjs)
- [React Client](./EXAMPLES.md#react-client)

---

## 🔗 External Resources

- [AI SDK Documentation](https://ai-sdk.dev/docs) - Official documentation
- [GitHub Repository](https://github.com/vercel/ai) - Source code
- [GitHub Issues](https://github.com/vercel/ai/issues) - Report bugs
- [Discord Community](https://discord.gg/vercel) - Get help

---

## 📊 Documentation Statistics

- **Total Documentation Files**: 5
- **Total Sections**: 50+
- **Code Examples**: 100+
- **Real-World Use Cases**: 5
- **API References**: 15+

---

## 🤝 Contributing

Found an issue or want to improve the documentation?

1. Check [ARCHITECTURE.md](./ARCHITECTURE.md) to understand the codebase
2. See the main [CONTRIBUTING.md](../../../../../CONTRIBUTING.md) for guidelines
3. Submit a pull request or open an issue

---

## 📅 Last Updated

This documentation index was last updated: November 2025

For the latest updates, check the [CHANGELOG.md](../../../../../CHANGELOG.md).

---

## 💡 Tips

- **Bookmark this page** for quick access to all documentation
- **Use Ctrl+F** (or Cmd+F) to search for specific topics
- **Start with README.md** if you're new to the Agent module
- **Refer to EXAMPLES.md** when you need practical code
- **Check API.md** for detailed parameter information
- **Read ARCHITECTURE.md** if you want to contribute or extend

---

Happy coding! 🚀
