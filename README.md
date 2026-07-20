# groq-chat-vision-bot

Next.js playground for the [Groq](https://groq.com) API: streaming chat, vision/OCR, and speech-to-text. The API key stays server-side — the browser never sees it.

## Features

- **Chat** — streaming responses with a model dropdown (fetched live from your account), system prompt, temperature, and max-tokens controls.
- **Speed meter** — live tokens/sec, time-to-first-token, and token counts from Groq's usage data.
- **Vision / OCR** — upload an image and ask a question (requires a multimodal model enabled on your account).
- **Speech → Text** — upload audio, transcribe with Whisper.

## Setup

```bash
npm install
cp .env.example .env      # then add your GROQ_API_KEY
npm run dev
```

Open http://localhost:3000.

## Environment

| Var | Required | Notes |
|---|---|---|
| `GROQ_API_KEY` | yes | Get one at https://console.groq.com/keys |
| `GROQ_VISION_MODEL` | no | Multimodal model id for the vision tab |

## Structure

```
app/
  page.jsx            UI (chat / vision / speech tabs)
  api/chat/route.js   streaming chat + usage
  api/models/route.js chat-capable model list
  api/vision/route.js image proxy
  api/speech/route.js whisper proxy
lib/groq.js           server-only Groq client
scripts/              standalone CLI test scripts
```
