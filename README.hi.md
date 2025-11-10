# AI SDK

<div align="center">
  <h3>AI-संचालित एप्लिकेशन और एजेंट बनाने के लिए TypeScript टूलकिट</h3>
  <p>Vercel और Next.js टीम द्वारा निर्मित</p>
</div>

---

## 📖 परिचय

**AI SDK** एक शक्तिशाली TypeScript टूलकिट है जो डेवलपर्स को Next.js, React, Svelte, Vue जैसे लोकप्रिय फ्रेमवर्क और Node.js जैसे रनटाइम का उपयोग करके AI-संचालित एप्लिकेशन और एजेंट बनाने में मदद करता है। यह एक मुफ्त ओपन-सोर्स लाइब्रेरी है।

**वेबसाइट:** [ai-sdk.dev](https://ai-sdk.dev)

---

## ✨ मुख्य विशेषताएं

### 1. **एकीकृत प्रदाता आर्किटेक्चर**
- कई मॉडल प्रदाताओं (OpenAI, Anthropic, Google, आदि) के साथ इंटरैक्ट करने के लिए एकल API
- Vercel AI Gateway के लिए समर्थन
- विभिन्न AI प्रदाताओं में सुसंगत इंटरफ़ेस

### 2. **टेक्स्ट जनरेशन**
- टेक्स्ट रिस्पॉन्स जेनरेट करने के लिए सरल API
- एकीकृत इंटरफ़ेस के माध्यम से कई मॉडल के लिए समर्थन

### 3. **संरचित डेटा जनरेशन**
- स्कीमा सत्यापन के साथ संरचित ऑब्जेक्ट जेनरेट करें
- टाइप-सेफ स्कीमा के लिए Zod के साथ एकीकरण
- AI रिस्पॉन्स से संरचित जानकारी निकालने के लिए उत्तम

### 4. **एजेंट फ्रेमवर्क**
- `ToolLoopAgent` के साथ बिल्ट-इन एजेंट समर्थन
- टूल एकीकरण क्षमताएं
- जटिल वर्कफ़्लो और स्वायत्त एजेंट के लिए समर्थन

### 5. **UI एकीकरण**
- चैटबॉट और जेनरेटिव UI बनाने के लिए फ्रेमवर्क-अज्ञेयवादी हुक
- React, Svelte और Vue के लिए समर्पित पैकेज
- रियल-टाइम अपडेट के साथ स्ट्रीमिंग रिस्पॉन्स
- टूल इनवोकेशन विज़ुअलाइज़ेशन कंपोनेंट

### 6. **मल्टी-फ्रेमवर्क समर्थन**
- Next.js (App Router और Pages Router)
- React
- Svelte
- Vue
- Node.js रनटाइम समर्थन

---

## 🚀 शुरुआत करना

### आवश्यकताएं
- Node.js 18+ और npm (या कोई अन्य पैकेज मैनेजर)

### इंस्टॉलेशन

```bash
# कोर AI SDK इंस्टॉल करें
npm install ai

# प्रदाता पैकेज इंस्टॉल करें (वैकल्पिक)
npm install @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google

# UI फ्रेमवर्क पैकेज इंस्टॉल करें (उदाहरण के लिए, React के लिए)
npm install @ai-sdk/react
```

---

## 💡 उपयोग के उदाहरण

### टेक्स्ट जेनरेट करना

```typescript
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5',
  prompt: 'एजेंट क्या है?',
});
```

### संरचित डेटा जेनरेट करना

```typescript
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
  prompt: 'लसग्ना रेसिपी जेनरेट करें।',
});
```

### एजेंट बनाना

```typescript
import { ToolLoopAgent } from 'ai';

const sandboxAgent = new ToolLoopAgent({
  model: 'openai/gpt-5-codex',
  system: 'आप एक शेल एनवायरनमेंट तक पहुंच वाले एजेंट हैं।',
  tools: {
    local_shell: openai.tools.localShell({
      execute: async ({ action }) => {
        // टूल इम्प्लीमेंटेशन
      },
    }),
  },
});
```

---

## 📦 पैकेज संरचना

यह मोनोरेपो कई पैकेज शामिल करता है:

### कोर पैकेज
- `ai` - मुख्य AI SDK पैकेज
- `@ai-sdk/provider` - प्रदाता इंटरफ़ेस
- `@ai-sdk/provider-utils` - प्रदाता उपयोगिताएं

### AI प्रदाता
- `@ai-sdk/openai` - OpenAI प्रदाता
- `@ai-sdk/anthropic` - Anthropic प्रदाता
- `@ai-sdk/google` - Google AI प्रदाता
- `@ai-sdk/google-vertex` - Google Vertex AI प्रदाता
- `@ai-sdk/azure` - Azure OpenAI प्रदाता
- `@ai-sdk/amazon-bedrock` - Amazon Bedrock प्रदाता
- और कई अन्य...

### UI फ्रेमवर्क
- `@ai-sdk/react` - React एकीकरण
- `@ai-sdk/vue` - Vue एकीकरण
- `@ai-sdk/svelte` - Svelte एकीकरण
- `@ai-sdk/angular` - Angular एकीकरण
- `@ai-sdk/rsc` - React Server Components

### अन्य
- `@ai-sdk/langchain` - LangChain एकीकरण
- `@ai-sdk/llamaindex` - LlamaIndex एकीकरण

---

## 🛠️ विकास

### प्रोजेक्ट सेटअप

```bash
# डिपेंडेंसी इंस्टॉल करें
pnpm install

# सभी पैकेज बिल्ड करें
pnpm build

# डेवलपमेंट मोड में चलाएं
pnpm dev

# टेस्ट चलाएं
pnpm test

# लिंटिंग चलाएं
pnpm lint

# टाइप चेकिंग
pnpm type-check
```

### उपलब्ध स्क्रिप्ट

- `pnpm build` - सभी पैकेज बिल्ड करें
- `pnpm build:packages` - केवल पैकेज बिल्ड करें
- `pnpm build:examples` - केवल उदाहरण बिल्ड करें
- `pnpm dev` - डेवलपमेंट मोड शुरू करें
- `pnpm test` - टेस्ट चलाएं
- `pnpm lint` - कोड लिंट करें
- `pnpm prettier-fix` - कोड फॉर्मेट करें

---

## 📚 अतिरिक्त संसाधन

- **दस्तावेज़ीकरण:** [ai-sdk.dev](https://ai-sdk.dev) पर पूर्ण API संदर्भ और गाइड उपलब्ध हैं
- **टेम्पलेट:** विभिन्न उपयोग के मामलों, प्रदाताओं और फ्रेमवर्क के लिए पूर्व-निर्मित टेम्पलेट
- **समुदाय:** Vercel Community प्लेटफ़ॉर्म पर चर्चा में शामिल हों
- **योगदान:** रिपॉजिटरी में योगदान दिशानिर्देश उपलब्ध हैं
- **GitHub:** [github.com/vercel/ai](https://github.com/vercel/ai)

---

## 🤝 योगदान

हम समुदाय के योगदान का स्वागत करते हैं! कृपया योगदान करने से पहले [CONTRIBUTING.md](./CONTRIBUTING.md) देखें।

---

## 📄 लाइसेंस

यह प्रोजेक्ट Apache License के तहत लाइसेंस प्राप्त है। विवरण के लिए [LICENSE](./LICENSE) फ़ाइल देखें।

---

## 🌟 समर्थन

यदि आपको यह प्रोजेक्ट उपयोगी लगता है, तो कृपया इसे GitHub पर स्टार करें!

**बग रिपोर्ट करें:** [GitHub Issues](https://github.com/vercel/ai/issues)

---

<div align="center">
  <p>Vercel और Next.js टीम द्वारा ❤️ के साथ बनाया गया</p>
</div>
