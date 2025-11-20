![hero illustration](./assets/hero.gif)

# AI SDK

Le [AI SDK](https://ai-sdk.dev/docs) est une boîte à outils TypeScript conçue pour vous aider à créer des applications et des agents alimentés par l'IA en utilisant des frameworks populaires comme Next.js, React, Svelte, Vue et des environnements d'exécution comme Node.js.

Pour en savoir plus sur l'utilisation du AI SDK, consultez notre [Référence API](https://ai-sdk.dev/docs/reference) et notre [Documentation](https://ai-sdk.dev/docs).

## Installation

Vous aurez besoin de Node.js 18+ et npm (ou un autre gestionnaire de paquets) installé sur votre machine de développement locale.

```shell
npm install ai
```

## Architecture de Fournisseur Unifiée

Le AI SDK fournit une [API unifiée](https://ai-sdk.dev/docs/foundations/providers-and-models) pour interagir avec des fournisseurs de modèles comme [OpenAI](https://ai-sdk.dev/providers/ai-sdk-providers/openai), [Anthropic](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic), [Google](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai), et [plus encore](https://ai-sdk.dev/providers/ai-sdk-providers).

```shell
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
```

Alternativement, vous pouvez utiliser la [Vercel AI Gateway](https://vercel.com/docs/ai-gateway).

## Utilisation

### Générer du Texte

```ts
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5', // utiliser Vercel AI Gateway
  prompt: 'Qu\'est-ce qu\'un agent ?',
});
```

```ts
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

const { text } = await generateText({
  model: openai('gpt-5'), // utiliser l'API OpenAI Responses
  prompt: 'Qu\'est-ce qu\'un agent ?',
});
```

### Générer des Données Structurées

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
  prompt: 'Générer une recette de lasagne.',
});
```

### Agents

```ts
import { ToolLoopAgent } from 'ai';

const sandboxAgent = new ToolLoopAgent({
  model: 'openai/gpt-5-codex',
  system: 'Vous êtes un agent avec accès à un environnement shell.',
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

### Intégration UI

Le module [AI SDK UI](https://ai-sdk.dev/docs/ai-sdk-ui/overview) fournit un ensemble de hooks qui vous aident à créer des chatbots et des interfaces utilisateur génératives. Ces hooks sont agnostiques au framework, ils peuvent donc être utilisés dans Next.js, React, Svelte et Vue.

Vous devez installer le paquet pour votre framework, par exemple :

```shell
npm install @ai-sdk/react
```

#### Agent @/agent/image-generation-agent.ts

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

#### Route (Next.js App Router) @/app/api/chat/route.ts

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

#### Composant UI pour l'Outil @/component/image-generation-view.tsx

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
      return <div>Génération de l'image...</div>;
    case 'output-available':
      return <img src={`data:image/png;base64,${invocation.output.result}`} />;
  }
}
```

#### Page @/app/page.tsx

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

## Modèles

Nous avons créé des [modèles](https://ai-sdk.dev/docs/introduction#templates) qui incluent des intégrations AI SDK pour différents cas d'utilisation, fournisseurs et frameworks. Vous pouvez utiliser ces modèles pour démarrer avec votre application alimentée par l'IA.

## Communauté

La communauté AI SDK se trouve sur [GitHub Discussions](https://github.com/vercel/ai/discussions) où vous pouvez poser des questions, partager des idées et partager vos projets avec d'autres personnes.

## Contribution

Les contributions au AI SDK sont les bienvenues et grandement appréciées. Cependant, avant de vous lancer, nous aimerions que vous consultiez nos [Directives de Contribution](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md) pour vous assurer une expérience de contribution fluide au AI SDK.

## Auteurs

Cette bibliothèque est créée par les membres de l'équipe [Vercel](https://vercel.com) et [Next.js](https://nextjs.org), avec des contributions de la [Communauté Open Source](https://github.com/vercel/ai/graphs/contributors).
