![hero illustration](./packages/ai/assets/hero.gif)

# AI SDK

[AI SDK](https://ai-sdk.dev/docs)は、Next.js、React、Svelte、Vueなどの人気フレームワークや、Node.jsなどのランタイムを使用して、AI駆動のアプリケーションやエージェントを構築するために設計されたTypeScriptツールキットです。

AI SDKの使用方法の詳細については、[APIリファレンス](https://ai-sdk.dev/docs/reference)および[ドキュメント](https://ai-sdk.dev/docs)をご確認ください。

## インストール

ローカル開発環境にNode.js 18+とnpm（または他のパッケージマネージャー）がインストールされている必要があります。

```shell
npm install ai
```

## 統合プロバイダーアーキテクチャ

AI SDKは、[OpenAI](https://ai-sdk.dev/providers/ai-sdk-providers/openai)、[Anthropic](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic)、[Google](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai)、[その他](https://ai-sdk.dev/providers/ai-sdk-providers)のモデルプロバイダーと対話するための[統合API](https://ai-sdk.dev/docs/foundations/providers-and-models)を提供します。

```shell
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
```

または、[Vercel AI Gateway](https://vercel.com/docs/ai-gateway)を使用することもできます。

## 使用方法

### テキスト生成

```ts
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5', // Vercel AI Gatewayを使用
  prompt: 'What is an agent?',
});
```

```ts
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

const { text } = await generateText({
  model: openai('gpt-5'), // OpenAI Responses APIを使用
  prompt: 'What is an agent?',
});
```

### 構造化データの生成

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

### エージェント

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

### UI統合

[AI SDK UI](https://ai-sdk.dev/docs/ai-sdk-ui/overview)モジュールは、チャットボットや生成的ユーザーインターフェースの構築に役立つフックのセットを提供します。これらのフックはフレームワークに依存しないため、Next.js、React、Svelte、Vueで使用できます。

フレームワーク用のパッケージをインストールする必要があります。例：

```shell
npm install @ai-sdk/react
```

#### エージェント @/agent/image-generation-agent.ts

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

#### ルート（Next.js App Router） @/app/api/chat/route.ts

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

#### ツール用UIコンポーネント @/component/image-generation-view.tsx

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

#### ページ @/app/page.tsx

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

## テンプレート

さまざまなユースケース、プロバイダー、フレームワークに対応したAI SDK統合を含む[テンプレート](https://ai-sdk.dev/docs/introduction#templates)を用意しています。これらのテンプレートを使用して、AI駆動のアプリケーションを開始できます。

## コミュニティ

AI SDKコミュニティは[GitHub Discussions](https://github.com/vercel/ai/discussions)にあり、質問をしたり、アイデアを共有したり、他の人とプロジェクトを共有したりできます。

## 貢献

AI SDKへの貢献を歓迎し、高く評価しています。ただし、すぐに始める前に、AI SDKへの貢献がスムーズに行えるよう、[貢献ガイドライン](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md)をご確認ください。

## 著者

このライブラリは[Vercel](https://vercel.com)および[Next.js](https://nextjs.org)チームメンバーによって作成され、[オープンソースコミュニティ](https://github.com/vercel/ai/graphs/contributors)からの貢献を受けています。
