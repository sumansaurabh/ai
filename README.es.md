# AI SDK

El AI SDK es un kit de herramientas de TypeScript diseñado para ayudar a los desarrolladores a crear aplicaciones de IA con React / Next.js / Svelte / Node.js.

## Características

- **Soporte multi-framework**: Funciona con React, Next.js, Svelte y Node.js.
- **TypeScript**: Soporte completo de TypeScript.
- **Proveedores de IA**: Integración con varios proveedores de IA.

## Instalación

```bash
npm install ai
```

## Uso

```typescript
import { generateText } from 'ai';

const result = await generateText({
  model: 'openai:gpt-4',
  prompt: 'Hello, world!',
});
```

[Ver la documentación para más información](https://ai-sdk.dev/docs)