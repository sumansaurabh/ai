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
- टेक्स्ट प्रतिक्रियाएं उत्पन्न करने के लिए सरल API
- एकीकृत इंटरफ़ेस के माध्यम से कई मॉडल के लिए समर्थन

### 3. **संरचित डेटा जनरेशन**
- स्कीमा सत्यापन के साथ संरचित ऑब्जेक्ट उत्पन्न करें
- टाइप-सुरक्षित स्कीमा के लिए Zod के साथ एकीकरण
- AI प्रतिक्रियाओं से संरचित जानकारी निकालने के लिए उत्तम

### 4. **एजेंट फ्रेमवर्क**
- `ToolLoopAgent` के साथ अंतर्निहित एजेंट समर्थन
- टूल एकीकरण क्षमताएं
- जटिल वर्कफ़्लो और स्वायत्त एजेंटों के लिए समर्थन

### 5. **UI एकीकरण**
- चैटबॉट और जेनरेटिव UI बनाने के लिए फ्रेमवर्क-अज्ञेयवादी हुक
- React, Svelte और Vue के लिए समर्पित पैकेज
- रीयल-टाइम अपडेट के साथ स्ट्रीमिंग प्रतिक्रियाएं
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

- Node.js 18+ 
- npm, pnpm, या yarn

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

### टेक्स्ट जनरेट करना

```typescript
import { generateText } from 'ai';

const { text } = await generateText({
  model: 'openai/gpt-5',
  prompt: 'एजेंट क्या है?',
});

console.log(text);
```

### संरचित डेटा जनरेट करना

```typescript
import { generateObject } from 'ai';
import { z } from 'zod';

const { object } = await generateObject({
  model: 'openai/gpt-4.1',
  schema: z.object({
    recipe: z.object({
      name: z.string(),
      ingredients: z.array(
        z.object({ 
          name: z.string(), 
          amount: z.string() 
        })
      ),
      steps: z.array(z.string()),
    }),
  }),
  prompt: 'लसग्ना की रेसिपी बनाएं।',
});

console.log(object.recipe);
```

### एजेंट बनाना

```typescript
import { ToolLoopAgent } from 'ai';

const sandboxAgent = new ToolLoopAgent({
  model: 'openai/gpt-5-codex',
  system: 'आप एक शेल वातावरण तक पहुंच वाले एजेंट हैं।',
  tools: {
    local_shell: openai.tools.localShell({
      execute: async ({ action }) => {
        // टूल कार्यान्वयन
      },
    }),
  },
});

const result = await sandboxAgent.run({
  prompt: 'वर्तमान डायरेक्टरी में फाइलें सूचीबद्ध करें',
});
```

---

## 📦 पैकेज संरचना

यह मोनोरेपो निम्नलिखित पैकेज शामिल करता है:

### कोर पैकेज
- `ai` - मुख्य AI SDK पैकेज
- `@ai-sdk/provider` - प्रदाता इंटरफ़ेस
- `@ai-sdk/provider-utils` - प्रदाता उपयोगिताएं

### AI प्रदाता
- `@ai-sdk/openai` - OpenAI एकीकरण
- `@ai-sdk/anthropic` - Anthropic (Claude) एकीकरण
- `@ai-sdk/google` - Google AI एकीकरण
- `@ai-sdk/google-vertex` - Google Vertex AI
- `@ai-sdk/mistral` - Mistral AI
- `@ai-sdk/cohere` - Cohere
- `@ai-sdk/replicate` - Replicate
- और कई अन्य...

### UI फ्रेमवर्क
- `@ai-sdk/react` - React हुक और कंपोनेंट
- `@ai-sdk/vue` - Vue कंपोज़ेबल
- `@ai-sdk/svelte` - Svelte स्टोर और हेल्पर
- `@ai-sdk/angular` - Angular सेवाएं

### विशेष एकीकरण
- `@ai-sdk/langchain` - LangChain एकीकरण
- `@ai-sdk/llamaindex` - LlamaIndex एकीकरण

---

## 🛠️ विकास

### रिपॉजिटरी सेटअप

```bash
# रिपॉजिटरी क्लोन करें
git clone https://github.com/vercel/ai.git
cd ai

# निर्भरताएं इंस्टॉल करें
pnpm install

# सभी पैकेज बनाएं
pnpm build

# विकास मोड में चलाएं
pnpm dev
```

### उपलब्ध स्क्रिप्ट

```bash
pnpm build              # सभी पैकेज बनाएं
pnpm build:packages     # केवल पैकेज बनाएं
pnpm build:examples     # केवल उदाहरण बनाएं
pnpm dev                # विकास मोड
pnpm test               # टेस्ट चलाएं
pnpm lint               # कोड लिंट करें
pnpm type-check         # TypeScript जांच करें
pnpm prettier-fix       # कोड फॉर्मेट करें
```

---

## 📚 अतिरिक्त संसाधन

- **दस्तावेज़ीकरण:** [ai-sdk.dev](https://ai-sdk.dev) पर पूर्ण API संदर्भ और गाइड उपलब्ध हैं
- **टेम्पलेट:** विभिन्न उपयोग के मामलों, प्रदाताओं और फ्रेमवर्क के लिए पूर्व-निर्मित टेम्पलेट
- **समुदाय:** प्रश्नों, विचारों और परियोजना साझाकरण के लिए Vercel समुदाय
- **GitHub:** [github.com/vercel/ai](https://github.com/vercel/ai)

---

## 🤝 योगदान

योगदान का स्वागत है! कृपया पुल रिक्वेस्ट सबमिट करने से पहले [योगदान दिशानिर्देश](CONTRIBUTING.md) की समीक्षा करें।

### योगदान कैसे करें

1. रिपॉजिटरी को फोर्क करें
2. अपनी फीचर ब्रांच बनाएं (`git checkout -b feature/amazing-feature`)
3. अपने परिवर्तन कमिट करें (`git commit -m 'Add some amazing feature'`)
4. ब्रांच में पुश करें (`git push origin feature/amazing-feature`)
5. एक पुल रिक्वेस्ट खोलें

---

## 📄 लाइसेंस

यह प्रोजेक्ट Apache License के तहत लाइसेंस प्राप्त है। विवरण के लिए [LICENSE](LICENSE) फ़ाइल देखें।

---

## 🔗 लिंक

- **होमपेज:** https://ai-sdk.dev/docs
- **रिपॉजिटरी:** https://github.com/vercel/ai
- **समस्याएं:** https://github.com/vercel/ai/issues
- **चेंजलॉग:** [CHANGELOG.md](CHANGELOG.md)

---

<div align="center">
  <p>Vercel और Next.js टीम द्वारा ❤️ के साथ बनाया गया</p>
  <p>
    <a href="https://github.com/vercel/ai/stargazers">⭐ GitHub पर स्टार करें</a>
  </p>
</div>
