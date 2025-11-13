![hero illustration](./packages/ai/assets/hero.gif)

# AI SDK

[AI SDK](https://ai-sdk.dev/docs) es un conjunto de herramientas de TypeScript diseñado para ayudarte a construir aplicaciones y agentes impulsados por IA utilizando frameworks populares como Next.js, React, Svelte, Vue y entornos de ejecución como Node.js.

Para obtener más información sobre cómo usar AI SDK, consulta nuestra [Referencia de API](https://ai-sdk.dev/docs/reference) y [Documentación](https://ai-sdk.dev/docs).

## Instalación

Necesitarás Node.js 18+ y npm (u otro gestor de paquetes) instalado en tu máquina de desarrollo local.

```shell
npm install ai
```

## Arquitectura Unificada de Proveedores

AI SDK proporciona una [API unificada](https://ai-sdk.dev/docs/foundations/providers-and-models) para interactuar con proveedores de modelos como [OpenAI](https://ai-sdk.dev/providers/ai-sdk-providers/openai), [Anthropic](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic), [Google](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai) y [más](https://ai-sdk.dev/providers/ai-sdk-providers).

```shell
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
```

Alternativamente, puedes usar [Vercel AI Gateway](https://vercel.com/docs/ai-gateway).

## Uso

### Generación de Texto

```ts
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5', // usar Vercel AI Gateway
  prompt: 'What is an agent?',
});
```

```ts
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

const { text } = await generateText({
  model: openai('gpt-5'), // usar OpenAI Responses API
  prompt: 'What is an agent?',
});
```

### Generación de Datos Estructurados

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

### Agentes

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

### Integración de UI

El módulo [AI SDK UI](https://ai-sdk.dev/docs/ai-sdk-ui/overview) proporciona un conjunto de hooks que te ayudan a construir chatbots e interfaces de usuario generativas. Estos hooks son agnósticos del framework, por lo que se pueden usar en Next.js, React, Svelte y Vue.

Necesitas instalar el paquete para tu framework, por ejemplo:

```shell
npm install @ai-sdk/react
```

#### Agente @/agent/image-generation-agent.ts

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

#### Ruta (Next.js App Router) @/app/api/chat/route.ts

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

#### Componente UI para Herramienta @/component/image-generation-view.tsx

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

#### Página @/app/page.tsx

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

## Plantillas

Hemos construido [plantillas](https://ai-sdk.dev/docs/introduction#templates) que incluyen integraciones de AI SDK para diferentes casos de uso, proveedores y frameworks. Puedes usar estas plantillas para comenzar con tu aplicación impulsada por IA.

## Comunidad

La comunidad de AI SDK se puede encontrar en [GitHub Discussions](https://github.com/vercel/ai/discussions) donde puedes hacer preguntas, expresar ideas y compartir tus proyectos con otras personas.

## Contribución

Las contribuciones a AI SDK son bienvenidas y muy apreciadas. Sin embargo, antes de comenzar, nos gustaría que revises nuestras [Directrices de Contribución](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md) para asegurarte de tener una experiencia fluida al contribuir a AI SDK.

## Autores

Esta biblioteca fue creada por miembros del equipo de [Vercel](https://vercel.com) y [Next.js](https://nextjs.org), con contribuciones de la [Comunidad de Código Abierto](https://github.com/vercel/ai/graphs/contributors).
