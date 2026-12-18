# DevMentor — AI Developer Learning Companion

> Milestone 5 Capstone · **Flavour B — Developer Learning Companion**

Upload the documentation, technical books and course notes for the stack you're learning. DevMentor turns them into:

- 💬 **Chat with citations**: streaming answers grounded in *your* PDFs, citing document + page, and an honest "not in your material" fallback
- 🃏 **Flashcards**: Zod-validated, reviewed with flip cards and Leitner spaced repetition
- 🧠 **Quizzes**: concept checks + **"explain this code"** questions, scored on the server, with history and weak-topic detection
- 🎙️ **Voice mode**: speak (Whisper) → grounded answer → hear it (TTS), with visible states and graceful mic and TTS failure handling
- 🗓️ **Study-plan agent**: tool-calling agent that builds a topic-by-topic roadmap with dated practice tasks; every tool call is shown, and the dashboard stays in sync

**Live demo:** _add your Render URL_ · **Demo video:** _add link_ · **Planning doc:** [PROJECT_PLAN.md](PROJECT_PLAN.md)

### Test credentials
| Account | Email | Password |
|---|---|---|
| User A | `alice@devmentor.test` | _set on deploy_ |
| User B | `bob@devmentor.test` | _set on deploy_ |

---

## Architecture

```mermaid
flowchart LR
  B[React SPA<br/>Vite · TanStack Query · useChat] -->|cookie JWT| API[Express 5 API]
  API --> AUTH[requireAuth + rate limits]
  AUTH --> ING[Ingest<br/>unpdf → chunk → embedMany]
  AUTH --> RAG[Retrieve<br/>embed → vector search → hybrid re-rank]
  AUTH --> GEN[Structured output<br/>Output.object + Zod]
  AUTH --> AG[Agent loop<br/>streamText + tools + isStepCount 12]
  AUTH --> VO[Voice<br/>Whisper · TTS]
  ING --> VS[(Vector store<br/>Mongo dev / Pinecone prod)]
  RAG --> VS
  ING & RAG & GEN & AG --> DB[(MongoDB)]
  RAG & GEN & AG --> CL[Claude via AI SDK]
  ING & RAG & VO --> OA[OpenAI embeddings · whisper-1 · gpt-4o-mini-tts]
```

**One question, end to end:** upload → `unpdf` per-page text → 1,200-char chunks / 200 overlap (page-tagged) → `text-embedding-3-small` → vector store (scoped by `userId`) → question embedded → top-20 cosine → hybrid re-rank (0.8·cosine + 0.2·keyword) → top-6 above threshold → `data-citations` part streamed first → `streamText` answer citing `[n]` → UI renders source chips (doc · page) → conversation saved in `onEnd`.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, JavaScript (JSX), Tailwind v4, shadcn-style components, React Router, TanStack Query, `@ai-sdk/react` |
| Backend | Node, Express 5, JavaScript (ES modules), Mongoose, Zod 4, multer, helmet, express-rate-limit, bcryptjs, jsonwebtoken |
| AI | Vercel AI SDK v7 (`streamText`, `generateText` + `Output.object`, `tool`, `embedMany`, `transcribe`, `generateSpeech`) |
| Models | Switch with `AI_PROVIDER`. **`anthropic`**: Claude (`claude-opus-5-5` by default, set with `CHAT_MODEL`) for chat, structured output and the agent; OpenAI for embeddings, Whisper and TTS. **`gemini`** ($0 demo mode): Gemini (`gemini-3.5-flash-lite`) for chat, structured output, the agent and embeddings; Groq-hosted Whisper for speech-to-text; the browser speaks answers |
| Data | MongoDB (Atlas), Pinecone (prod vectors) or Mongo cosine (local) |

## Features ↔ requirements

See the full checklist in [PROJECT_PLAN.md §1](PROJECT_PLAN.md#1-requirement--implementation-map). Highlights:

- **Per-user isolation:** every query filters by `userId`; Pinecone uses one namespace per user; agent tools are bound to the user server-side, so the model can't pass a user id.
- **History is server-owned:** the client sends only the newest message, so a user can't forge earlier assistant turns or tool results.
- **Quiz answers never reach the browser** before submission; scoring happens on the server.
- **Upload validation:** 15 MB, `application/pdf` mimetype, `%PDF-` magic bytes, ≤ 300 pages, scanned-PDF detection.

## Local setup

Prerequisites: Node 20+ (tested on Node 26). MongoDB is optional, because `MONGODB_URI=memory` runs a throwaway in-memory database.

```powershell
npm run install:all
```

```powershell
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env`: set `JWT_SECRET` to a long random string and `MONGODB_URI` (your Atlas URI, or `memory`). Then pick the AI setup:

- **Free demo mode ($0, no card):** `AI_PROVIDER=gemini`, plus `GOOGLE_GENERATIVE_AI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) and `GROQ_API_KEY` from the [Groq console](https://console.groq.com/keys).
- **Production quality (paid):** `AI_PROVIDER=anthropic`, plus `ANTHROPIC_API_KEY` and `OPENAI_API_KEY`.

Restart the backend after editing `.env`; it does not reload env changes on its own.

**Free-tier troubleshooting.** The chat shows what went wrong:
- *"Today's free-tier quota for this AI model is used up"*: each Gemini model has its own daily request limit. `gemini-3.5-flash` allows only about 20 a day; the default `gemini-3.5-flash-lite` allows far more. Leave `CHAT_MODEL` blank to use the default.
- *"rate limit was reached"*: too many requests in a minute. Wait a minute and press Retry.
- *"model is overloaded right now"*: Google is briefly at capacity. The backend already retries these up to 3 times; press Retry. Documents embedded under one provider must be re-uploaded after switching, because the two embedding models produce different vectors.

Then run the backend and the frontend in two terminals:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

Open http://localhost:5173. Vite proxies `/api` to `:4000`, so the auth cookie is same-origin.

Need a quick test PDF? `node backend/scripts/make-sample-pdf.js sample.pdf` writes a 3-page Go concurrency sample.

## Deployment (Render, one service)

| Setting | Value |
|---|---|
| Build command | `npm run install:all && npm run build` |
| Start command | `npm start` |
| Env | `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `AI_PROVIDER` and that provider's keys, `CHAT_MODEL` (optional), `VECTOR_STORE=pinecone`, `PINECONE_API_KEY`, `PINECONE_INDEX` |

The API serves the built SPA from `frontend/dist`, so the frontend and API share one origin: no CORS and no third-party cookies. Pinecone index: dimension **1536**, metric **cosine**.

## Cost

| Per study session (15 chats, 1 deck, 1 quiz, 5 voice Qs, 1 agent plan) | Opus 5.5 ($4/$20 per M) | Haiku 5.5 ($0.10/$0.50 per M) |
|---|---|---|
| Total | **≈ $0.77** | **≈ $0.04** |
| Per active user / month (~12 sessions) | ≈ $9 | ≈ $0.50 |

**Free demo mode (`AI_PROVIDER=gemini`): $0.** Gemini and Groq free tiers need no card, and text-to-speech runs in the browser. The trade-offs are low daily request limits (check your project's limits in Google AI Studio and the Groq console), slightly weaker multi-step tool use than Claude, and Google may use free-tier inputs to improve its products, so upload only public material.

Paid mode (`AI_PROVIDER=anthropic`): embeddings are about $0.002 per 200-page PDF. Whisper costs $0.006/min and TTS about $0.015/min. The per-action breakdown is in [PROJECT_PLAN.md §8](PROJECT_PLAN.md#8-cost-copy-into-readme).

**Why this model?** Claude Opus 5.5 is the default because grounding and multi-step tool use are the core of the product. Because the model is a single env var, switching to `claude-haiku-5-5` cuts cost about 20× if quality holds in your testing.

**Token controls:** top-6 retrieved chunks only · history trimmed to the last 12 messages · `effort: low` for chat and voice, `medium` for structured output and the agent · `maxOutputTokens` set on every route · voice answers ≤ 120 words · generation samples ≤ 12 chunks · embeddings computed once at ingest · per-user rate limits · agent capped at 12 steps.

## Project structure

```
backend/src  config · db · prompts · middleware/ · models/ · schemas/ · services/ · routes/
frontend/src  lib/ · context/ · hooks/ · components/{ui,layout,chat,agent} · pages/
```
