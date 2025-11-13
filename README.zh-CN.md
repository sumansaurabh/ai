![hero illustration](./assets/hero.gif)

# AI SDK

[AI SDK](https://ai-sdk.dev/docs) 是一个 TypeScript 工具包，旨在帮助您使用流行的框架（如 Next.js、React、Svelte、Vue）和运行时（如 Node.js）构建 AI 驱动的应用程序和智能体。

要了解有关如何使用 AI SDK 的更多信息，请查看我们的 [API 参考文档](https://ai-sdk.dev/docs/reference) 和 [文档](https://ai-sdk.dev/docs)。

## 安装

您需要在本地开发机器上安装 Node.js 18+ 和 npm（或其他包管理器）。

```shell
npm install ai
```

## 统一的提供商架构

AI SDK 提供了一个 [统一的 API](https://ai-sdk.dev/docs/foundations/providers-and-models) 来与模型提供商进行交互，如 [OpenAI](https://ai-sdk.dev/providers/ai-sdk-providers/openai)、[Anthropic](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic)、[Google](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai) 以及 [更多](https://ai-sdk.dev/providers/ai-sdk-providers)。

```shell
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
```

或者，您可以使用 [Vercel AI Gateway](https://vercel.com/docs/ai-gateway)。

## 使用方法

### 生成文本

```ts
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5', // use Vercel AI Gateway
  prompt: 'What is an agent?',
});
```

```ts
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

const { text } = await generateText({
  model: openai('gpt-5'), // use OpenAI Responses API
  prompt: 'What is an agent?',
});
```

### 生成结构化数据

```ts
import { generateObject } from 'ai';
import { z } from 'zod';

const { object } = await generateObject({
  model: 'openai/gpt-4.1',
  schema: z.object({
    recipe: z.object({
      name: z.string(),
      ingredients: z.array(z.object({ name: z.string(), amount: z.string() })),
      steps: z.array(z.string()),
    }),
  }),
  prompt: 'Generate a lasagna recipe.',
});
```

### 智能体

```ts
import { ToolLoopAgent } from 'ai';

const sandboxAgent = new ToolLoopAgent({
  model: 'openai/gpt-5-codex',
  system: 'You are an agent with access to a shell environment.',
  tools: {
    local_shell: openai.tools.localShell({
      execute: async ({ action }) => {
        const [cmd, ...args] = action.command;
        const sandbox = await getSandbox(); // Vercel Sandbox
        const command = await sandbox.runCommand({ cmd, args });
        return { output: await command.stdout() };
      },
    }),
  },
});
```

### UI 集成

[AI SDK UI](https://ai-sdk.dev/docs/ai-sdk-ui/overview) 模块提供了一组钩子（hooks），帮助您构建聊天机器人和生成式用户界面。这些钩子与框架无关，因此可以在 Next.js、React、Svelte 和 Vue 中使用。

您需要为您的框架安装相应的包，例如：

```shell
npm install @ai-sdk/react
```

#### 智能体 @/agent/image-generation-agent.ts

```ts
import { openai } from '@ai-sdk/openai';
import { ToolLoopAgent, InferAgentUIMessage } from 'ai';

export const imageGenerationAgent = new ToolLoopAgent({
  model: openai('gpt-5'),
  tools: {
    image_generation: openai.tools.imageGeneration({
      partialImages: 3,
    }),
  },
});

export type ImageGenerationAgentMessage = InferAgentUIMessage<
  typeof imageGenerationAgent
>;
```

#### 路由（Next.js App Router）@/app/api/chat/route.ts

```tsx
import { imageGenerationAgent } from '@/agent/image-generation-agent';
import { createAgentUIStreamResponse } from 'ai';

export async function POST(req: Request) {
  const { messages } = await req.json();

  return createAgentUIStreamResponse({
    agent: imageGenerationAgent,
    messages,
  });
}
```

#### 工具的 UI 组件 @/component/image-generation-view.tsx

```tsx
import { openai } from '@ai-sdk/openai';
import { UIToolInvocation } from 'ai';

export default function ImageGenerationView({
  invocation,
}: {
  invocation: UIToolInvocation<ReturnType<typeof openai.tools.imageGeneration>>;
}) {
  switch (invocation.state) {
    case 'input-available':
      return <div>Generating image...</div>;
    case 'output-available':
      return <img src={`data:image/png;base64,${invocation.output.result}`} />;
  }
}
```

#### 页面 @/app/page.tsx

```tsx
'use client';

import { ImageGenerationAgentMessage } from '@/agent/image-generation-agent';
import ImageGenerationView from '@/component/image-generation-view';
import { useChat } from '@ai-sdk/react';

export default function Page() {
  const { messages, status, sendMessage } =
    useChat<ImageGenerationAgentMessage>();

  const [input, setInput] = useState('');
  const handleSubmit = e => {
    e.preventDefault();
    sendMessage({ text: input });
    setInput('');
  };

  return (
    <div>
      {messages.map(message => (
        <div key={message.id}>
          <strong>{`${message.role}: `}</strong>
          {message.parts.map((part, index) => {
            switch (part.type) {
              case 'text':
                return <div key={index}>{part.text}</div>;
              case 'tool-image_generation':
                return <ImageGenerationView key={index} invocation={part} />;
            }
          })}
        </div>
      ))}

      <form onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={status !== 'ready'}
        />
      </form>
    </div>
  );
}
```

## 模板

我们构建了包含不同用例、提供商和框架的 AI SDK 集成的 [模板](https://ai-sdk.dev/docs/introduction#templates)。您可以使用这些模板来开始构建您的 AI 驱动应用程序。

## 社区

AI SDK 社区可以在 [GitHub Discussions](https://github.com/vercel/ai/discussions) 上找到，您可以在那里提问、表达想法，并与其他人分享您的项目。

## 贡献

我们欢迎并高度赞赏对 AI SDK 的贡献。但是，在您开始之前，我们希望您查看我们的 [贡献指南](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md)，以确保您在为 AI SDK 做出贡献时有一个顺畅的体验。

## 作者

该库由 [Vercel](https://vercel.com) 和 [Next.js](https://nextjs.org) 团队成员创建，并得到了 [开源社区](https://github.com/vercel/ai/graphs/contributors) 的贡献。
