![hero illustration](./assets/hero.gif)

# AI SDK

[AI SDK](https://ai-sdk.dev/docs) एक TypeScript टूलकिट है जो आपको Next.js, React, Svelte, Vue जैसे लोकप्रिय फ्रेमवर्क और Node.js जैसे रनटाइम का उपयोग करके AI-संचालित एप्लिकेशन और एजेंट बनाने में मदद करने के लिए डिज़ाइन किया गया है।

AI SDK का उपयोग करने के बारे में अधिक जानने के लिए, हमारे [API संदर्भ](https://ai-sdk.dev/docs/reference) और [दस्तावेज़ीकरण](https://ai-sdk.dev/docs) देखें।

## इंस्टॉलेशन

आपको अपनी स्थानीय विकास मशीन पर Node.js 18+ और npm (या कोई अन्य पैकेज मैनेजर) इंस्टॉल करना होगा।

```shell
npm install ai
```

## एकीकृत प्रदाता आर्किटेक्चर

AI SDK [OpenAI](https://ai-sdk.dev/providers/ai-sdk-providers/openai), [Anthropic](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic), [Google](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai), और [अधिक](https://ai-sdk.dev/providers/ai-sdk-providers) जैसे मॉडल प्रदाताओं के साथ इंटरैक्ट करने के लिए एक [एकीकृत API](https://ai-sdk.dev/docs/foundations/providers-and-models) प्रदान करता है।

```shell
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
```

वैकल्पिक रूप से आप [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) का उपयोग कर सकते हैं।

## उपयोग

### टेक्स्ट जनरेट करना

```ts
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5', // Vercel AI Gateway का उपयोग करें
  prompt: 'एजेंट क्या है?',
});
```

```ts
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

const { text } = await generateText({
  model: openai('gpt-5'), // OpenAI Responses API का उपयोग करें
  prompt: 'एजेंट क्या है?',
});
```

### संरचित डेटा जनरेट करना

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
  prompt: 'लसग्ना रेसिपी जनरेट करें।',
});
```

### एजेंट

```ts
import { ToolLoopAgent } from 'ai';

const sandboxAgent = new ToolLoopAgent({
  model: 'openai/gpt-5-codex',
  system: 'आप एक शेल वातावरण तक पहुंच वाले एजेंट हैं।',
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

### UI एकीकरण

[AI SDK UI](https://ai-sdk.dev/docs/ai-sdk-ui/overview) मॉड्यूल हुक का एक सेट प्रदान करता है जो आपको चैटबॉट और जनरेटिव यूजर इंटरफेस बनाने में मदद करता है। ये हुक फ्रेमवर्क-अज्ञेयवादी हैं, इसलिए इन्हें Next.js, React, Svelte, और Vue में उपयोग किया जा सकता है।

आपको अपने फ्रेमवर्क के लिए पैकेज इंस्टॉल करना होगा, उदाहरण के लिए:

```shell
npm install @ai-sdk/react
```

#### चैटबॉट

```tsx
'use client';

import { useChat } from '@ai-sdk/react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat();
  return (
    <div>
      {messages.map(m => (
        <div key={m.id}>
          {m.role}: {m.content}
        </div>
      ))}

      <form onSubmit={handleSubmit}>
        <input
          value={input}
          placeholder="कुछ कहें..."
          onChange={handleInputChange}
        />
      </form>
    </div>
  );
}
```

#### टूल इनवोकेशन

```tsx
'use client';

import { useChat } from '@ai-sdk/react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    maxSteps: 5,
  });

  return (
    <div>
      {messages.map(message => (
        <div key={message.id}>
          <div>
            {message.role === 'user' ? 'उपयोगकर्ता: ' : 'AI: '}
            {message.content}
          </div>

          <div>
            {message.toolInvocations?.map(toolInvocation => {
              const { toolName, toolCallId, state } = toolInvocation;

              if (state === 'result') {
                return (
                  <div key={toolCallId}>
                    {toolName} का परिणाम:
                    {toolInvocation.result}
                  </div>
                );
              } else {
                return (
                  <div key={toolCallId}>
                    {toolName} को कॉल कर रहे हैं...
                  </div>
                );
              }
            })}
          </div>
        </div>
      ))}

      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} />
      </form>
    </div>
  );
}
```

## टेम्पलेट्स

हमने आपको शुरू करने में मदद करने के लिए [टेम्पलेट्स](https://ai-sdk.dev/docs/getting-started/templates) का एक सेट बनाया है:

```shell
npx create-next-app@latest my-ai-app -e https://github.com/vercel/ai/tree/main/examples/next-openai
```

## मुख्य विशेषताएं

### 1. **एकीकृत प्रदाता आर्किटेक्चर**
- कई मॉडल प्रदाताओं (OpenAI, Anthropic, Google, आदि) के साथ इंटरैक्ट करने के लिए एकल API
- Vercel AI Gateway के लिए समर्थन
- विभिन्न AI प्रदाताओं में सुसंगत इंटरफ़ेस

### 2. **टेक्स्ट जनरेशन**
- टेक्स्ट प्रतिक्रियाएं उत्पन्न करने के लिए सरल API
- कई मॉडल के लिए समर्थन (GPT-5, आदि)
- लचीला प्रॉम्प्ट-आधारित इंटरैक्शन

### 3. **संरचित डेटा जनरेशन**
- स्कीमा सत्यापन के साथ संरचित ऑब्जेक्ट जनरेट करें
- टाइप-सुरक्षित स्कीमा के लिए Zod के साथ एकीकरण
- AI प्रतिक्रियाओं से संरचित जानकारी निकालने के लिए बिल्कुल सही

### 4. **एजेंट फ्रेमवर्क**
- AI एजेंट बनाने के लिए बिल्ट-इन `ToolLoopAgent`
- टूल एकीकरण क्षमताएं (जैसे, शेल वातावरण, सैंडबॉक्स)
- सिस्टम प्रॉम्प्ट और टूल निष्पादन समर्थन

### 5. **UI एकीकरण**
- चैटबॉट और जनरेटिव UI के लिए फ्रेमवर्क-अज्ञेयवादी हुक
- React (`@ai-sdk/react`), Svelte, और Vue के लिए समर्पित पैकेज
- रीयल-टाइम स्ट्रीमिंग प्रतिक्रियाएं
- टूल इनवोकेशन विज़ुअलाइज़ेशन घटक

### 6. **मल्टी-फ्रेमवर्क समर्थन**
- Next.js (App Router समर्थन)
- React
- Svelte
- Vue
- Node.js रनटाइम

### 7. **डेवलपर अनुभव**
- TypeScript-प्रथम डिज़ाइन
- व्यापक API संदर्भ और दस्तावेज़ीकरण
- विभिन्न उपयोग के मामलों के लिए तैयार टेम्पलेट्स
- सक्रिय समुदाय समर्थन

## आवश्यकताएं

- **Node.js:** 18.0.0 या उच्चतर
- **पैकेज मैनेजर:** npm, pnpm, या yarn

## योगदान

हम योगदान का स्वागत करते हैं! कृपया हमारे [योगदान दिशानिर्देश](./CONTRIBUTING.md) देखें।

## लाइसेंस

यह प्रोजेक्ट Apache License के तहत लाइसेंस प्राप्त है। विवरण के लिए [LICENSE](./LICENSE) फ़ाइल देखें।

## संसाधन

- **दस्तावेज़ीकरण:** [ai-sdk.dev/docs](https://ai-sdk.dev/docs)
- **API संदर्भ:** [ai-sdk.dev/docs/reference](https://ai-sdk.dev/docs/reference)
- **GitHub रिपॉजिटरी:** [github.com/vercel/ai](https://github.com/vercel/ai)
- **समस्याएं:** [github.com/vercel/ai/issues](https://github.com/vercel/ai/issues)

## समुदाय

- **GitHub Stars:** 19.2k+
- **योगदानकर्ता:** 567+
- **उपयोग:** 83.9k+ परियोजनाओं द्वारा उपयोग किया गया

---

Vercel और Next.js टीम द्वारा निर्मित ❤️
