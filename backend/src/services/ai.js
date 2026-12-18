import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAI } from '@ai-sdk/openai';
import { wrapLanguageModel } from 'ai';
import { config } from '../config.js';
import { HttpError } from '../middleware/errors.js';
/**
 * One place that knows which models we use. Switch with AI_PROVIDER in .env:
 *
 *  AI_PROVIDER=anthropic (production quality, paid)
 *    - Claude → chat, structured output, agent
 *    - OpenAI → embeddings, Whisper transcription, text-to-speech
 *
 *  AI_PROVIDER=gemini ($0 demo mode, free-tier keys, no card)
 *    - Google Gemini → chat, structured output, agent, embeddings
 *    - Groq → Whisper transcription (same whisper-large-v3 model)
 *    - Groq → backup chat model (FALLBACK_MODEL) when Gemini's quota is used up,
 *      its key is rejected or it stays overloaded. Embeddings have no backup.
 *    - Text-to-speech runs in the browser (speechSynthesis)
 */
const anthropic = config.anthropicKey ? createAnthropic({ apiKey: config.anthropicKey }) : null;
const openai = config.openaiKey ? createOpenAI({ apiKey: config.openaiKey }) : null;
const google = config.googleKey ? createGoogleGenerativeAI({ apiKey: config.googleKey }) : null;
const groq = config.groqKey ? createGroq({ apiKey: config.groqKey }) : null;
const isGemini = config.AI_PROVIDER === 'gemini';
/**
 * Free-tier quota errors (429) don't clear within seconds, and the SDK's retry
 * waits for the provider's suggested delay, which can be most of a minute. In
 * free mode the SDK doesn't retry, so quota errors fail fast with a clear
 * message; brief overloads (5xx) are retried by overloadRetryMiddleware below.
 * Paid mode keeps the SDK default.
 */
export const MAX_RETRIES = isGemini ? 0 : 2;
/** Both embedding setups produce 1536-dim vectors, so the Pinecone index works with either. */
export const EMBEDDING_DIMENSIONS = 1536;
export const EMBEDDING_MODEL = isGemini ? 'gemini-embedding-001' : 'text-embedding-3-small';
const notConfigured = (key) =>
  new HttpError(503, `AI is not configured: set ${key} on the server`, 'AI_NOT_CONFIGURED');
function need(client, key) {
  if (!client) throw notConfigured(key);
  return client;
}
/* ------------------------------------------------ Retry on overload (5xx) only */
const OVERLOAD_RETRIES = 3;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isOverloaded = (error) => Number(error?.statusCode ?? error?.code) >= 500;

/**
 * Retries a model call when the provider is briefly overloaded (e.g. Gemini
 * "503 high demand"), but never on quota errors (429), which fail fast with a
 * clear message. A streamed call can also fail with an error as its first real
 * chunk; that case is retried too, before anything reaches the user.
 */
async function withOverloadRetry(call, attempt = 0) {
  try {
    return await call();
  } catch (error) {
    if (attempt >= OVERLOAD_RETRIES || !isOverloaded(error)) throw error;
    console.warn(`AI provider overloaded (${error.statusCode}), retry ${attempt + 1}/${OVERLOAD_RETRIES}`);
    await sleep(2000 * (attempt + 1));
    return withOverloadRetry(call, attempt + 1);
  }
}

async function streamWithOverloadRetry(doStream, attempt = 0) {
  const result = await withOverloadRetry(doStream);
  const reader = result.stream.getReader();
  const buffered = [];
  // Look past metadata chunks to the first real one.
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    buffered.push(next.value);
    if (next.value.type === 'error' && isOverloaded(next.value.error) && attempt < OVERLOAD_RETRIES) {
      await reader.cancel();
      console.warn(`AI provider overloaded mid-stream, retry ${attempt + 1}/${OVERLOAD_RETRIES}`);
      await sleep(2000 * (attempt + 1));
      return streamWithOverloadRetry(doStream, attempt + 1);
    }
    if (next.value.type !== 'stream-start' && next.value.type !== 'response-metadata') break;
  }
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of buffered) controller.enqueue(chunk);
    },
    async pull(controller) {
      const next = await reader.read();
      if (next.done) controller.close();
      else controller.enqueue(next.value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
  return { ...result, stream };
}

const overloadRetryMiddleware = {
  specificationVersion: 'v4',
  wrapGenerate: ({ doGenerate }) => withOverloadRetry(doGenerate),
  wrapStream: ({ doStream }) => streamWithOverloadRetry(doStream),
};

/* ------------------------------------------- Groq backup for Gemini (free mode) */
const FALLBACK_COOLDOWN_MS = 10 * 60 * 1000;
let primaryDownUntil = 0;

/** Errors that a second provider can get around: quota, bad/expired key, outage. */
function shouldFallBack(error) {
  if (error?.name === 'AbortError') return false;
  const status = Number(error?.statusCode ?? error?.code);
  if ([401, 403, 429].includes(status) || status >= 500) return true;
  return status === 400 && /api[ _-]?key/i.test(String(error?.message ?? error?.responseBody ?? ''));
}

function noteFallback(error) {
  primaryDownUntil = Date.now() + FALLBACK_COOLDOWN_MS;
  console.warn(
    `Gemini unavailable (${error?.statusCode ?? error?.message}); using Groq ${config.fallbackModel} for the next 10 minutes`,
  );
}

/** A streamed call can fail with an error as its first real chunk; check before anything reaches the user. */
async function firstChunkError(result) {
  const reader = result.stream.getReader();
  const buffered = [];
  let failure = null;
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    buffered.push(next.value);
    if (next.value.type === 'error') failure = next.value.error;
    if (next.value.type !== 'stream-start' && next.value.type !== 'response-metadata') break;
  }
  if (failure) {
    await reader.cancel();
    return { failure };
  }
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of buffered) controller.enqueue(chunk);
    },
    async pull(controller) {
      const next = await reader.read();
      if (next.done) controller.close();
      else controller.enqueue(next.value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
  return { result: { ...result, stream } };
}

const fallbackMiddleware = (backup) => ({
  specificationVersion: 'v4',
  async wrapGenerate({ doGenerate, params }) {
    if (Date.now() < primaryDownUntil) return backup.doGenerate(params);
    try {
      return await doGenerate();
    } catch (error) {
      if (!shouldFallBack(error)) throw error;
      noteFallback(error);
      return backup.doGenerate(params);
    }
  },
  async wrapStream({ doStream, params }) {
    if (Date.now() < primaryDownUntil) return backup.doStream(params);
    let checked;
    try {
      checked = await firstChunkError(await doStream());
    } catch (error) {
      checked = { failure: error };
    }
    if (!checked.failure) return checked.result;
    if (!shouldFallBack(checked.failure)) throw checked.failure;
    noteFallback(checked.failure);
    return backup.doStream(params);
  },
});

export const chatModel = () => {
  const primary = wrapLanguageModel({
    model: isGemini
      ? need(google, 'GOOGLE_GENERATIVE_AI_API_KEY')(config.chatModel)
      : need(anthropic, 'ANTHROPIC_API_KEY')(config.chatModel),
    middleware: overloadRetryMiddleware,
  });
  if (!isGemini || !groq) return primary;
  return wrapLanguageModel({ model: primary, middleware: fallbackMiddleware(groq(config.fallbackModel)) });
};
export const embeddingModel = () =>
  isGemini
    ? need(google, 'GOOGLE_GENERATIVE_AI_API_KEY').embedding(EMBEDDING_MODEL)
    : need(openai, 'OPENAI_API_KEY').embeddingModel(EMBEDDING_MODEL);
export const transcriptionModel = () =>
  isGemini
    ? need(groq, 'GROQ_API_KEY').transcription('whisper-large-v3-turbo')
    : need(openai, 'OPENAI_API_KEY').transcription('whisper-1');
/** Only the paid setup has server-side TTS; in gemini mode the browser speaks. */
export const speechModel = () => {
  if (isGemini || !openai)
    throw new HttpError(501, 'Server text-to-speech is off; the browser voice is used instead.', 'TTS_BROWSER');
  return openai.speech('gpt-4o-mini-tts');
};
/**
 * Embedding options. Gemini returns 3072 dims by default; we truncate to 1536
 * (supported via Matryoshka training) and tell it whether the text is a
 * document chunk or a search query, which improves retrieval.
 */
export const embeddingOptions = (kind) =>
  isGemini
    ? {
        google: {
          outputDimensionality: EMBEDDING_DIMENSIONS,
          taskType: kind === 'document' ? 'RETRIEVAL_DOCUMENT' : 'RETRIEVAL_QUERY',
        },
      }
    : undefined;
/**
 * Reasoning depth is the main cost/latency lever.
 * `low` for conversational answers, `medium` for structured output and the agent.
 */
export const effort = (level) =>
  isGemini
    ? { google: { thinkingConfig: { thinkingLevel: level } }, groq: { reasoningEffort: level } }
    : { anthropic: { effort: level } };
export const aiStatus = () => ({
  provider: config.AI_PROVIDER,
  chat: Boolean(isGemini ? google : anthropic),
  embeddings: Boolean(isGemini ? google : openai),
  voice: Boolean(isGemini ? groq : openai),
  tts: isGemini ? 'browser' : openai ? 'server' : 'browser',
  model: config.chatModel,
  fallbackModel: isGemini && groq ? config.fallbackModel : null,
  vectorStore: config.VECTOR_STORE,
});
