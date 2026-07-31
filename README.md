# KnowledgeChat — RAG Chatbot Demo

## Live demo

https://upwork-demo-w1108-senior-full-stack.vercel.app


A grounded, source-cited RAG chatbot for a fictional company, **Acme SaaS**. Built to demonstrate a production-shaped retrieval-augmented chat experience in Next.js: streaming answers, cited knowledge-base snippets, in-session conversation memory, and a graceful fallback when no LLM key is present.

## What this demonstrates

- **Retrieval-augmented answers.** Every question is matched against a seeded ~12-chunk knowledge base (pricing, refunds, security, onboarding) using a deterministic TF-IDF bag-of-words vector search computed server-side (`lib/retrieval.ts`) — no external vector DB, embeddings cached in memory on first request.
- **Streaming, source-cited replies.** `/api/chat` streams the assistant's reply and returns the retrieved source snippets, rendered as cards under each answer.
- **Conversation memory.** Follow-up questions ("And how long does it take?") are resolved against recent conversation turns, so retrieval and the model see the right context.
- **Graceful fallback.** With no API key configured, the app answers from seeded canned responses (still grounded in the same knowledge base, still cited), clearly labeled "Fallback mode" — no crash, no blank screen.
- **Bring-your-own-key AI.** Live LLM answers are opt-in: open Settings, pick a provider (Anthropic, OpenAI, or Google), paste your own API key, and pick a model. The key lives only in your browser's `localStorage` and is sent only to your own `/api/chat` request for that call — this app never bills anyone's account but the visitor's, and never ships a hardcoded key.

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Vercel AI SDK (`streamText`) with pluggable `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google` providers
- Seeded JSON knowledge base + fallback answer set, no database
- Playwright for behavioral/acceptance tests

## Running locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. The app works immediately in fallback mode — no key required. To try live AI, open **Settings**, choose a provider, and paste your own API key.

### Tests

```bash
pnpm exec playwright install --with-deps chromium   # first time only
pnpm test
```

### Build

```bash
pnpm build
```
