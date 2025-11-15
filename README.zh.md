# AI SDK

AI SDK 是一个 TypeScript 工具包，旨在帮助开发者使用 React / Next.js / Svelte / Node.js 构建 AI 应用程序。

## 特性

- **多框架支持**：与 React、Next.js、Svelte 和 Node.js 兼容。
- **TypeScript**：完全支持 TypeScript。
- **AI 提供商**：与各种 AI 提供商集成。

## 安装

```bash
npm install ai
```

## 使用

```typescript
import { generateText } from 'ai';

const result = await generateText({
  model: 'openai:gpt-4',
  prompt: 'Hello, world!',
});
```

[查看文档以获取更多信息](https://ai-sdk.dev/docs)