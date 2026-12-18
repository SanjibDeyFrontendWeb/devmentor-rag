import { describeAiError } from './aiErrors.js';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError, notFound, toObjectId } from '../middleware/errors.js';
import { Conversation } from '../models/index.js';
/**
 * The client sends ONLY the newest user message. History is loaded from MongoDB,
 * so a user can't forge earlier assistant turns or tool results to steer the model,
 * and request bodies stay small.
 */
export const TurnBody = z.object({
  id: z.string(), // conversation id
  message: z.object({
    id: z.string().min(1).max(100),
    role: z.literal('user'),
    parts: z
      .array(z.object({ type: z.literal('text'), text: z.string().min(1).max(4000) }))
      .min(1)
      .max(5),
  }),
  documentId: z.string().nullable().optional(),
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export async function loadTurn(userId, body, kind) {
  const conv = await Conversation.findOne({ _id: toObjectId(body.id, 'Conversation'), userId, kind });
  if (!conv) throw notFound('Conversation');
  const stored = conv.messages ?? [];
  const message = body.message;
  // If the message already exists (regenerate), drop everything after it; otherwise append.
  const idx = stored.findIndex((m) => m.id === message.id);
  const messages = idx >= 0 ? stored.slice(0, idx + 1) : [...stored, message];
  return { conv, messages };
}
export const textOf = (m) =>
  m.parts
    .filter((p) => p.type === 'text')
    .map((p) => p.text)
    .join('\n');
/** Keep the last N messages to cap input tokens (memory within a session). */
export function trimHistory(messages, max = config.rag.historyMessages) {
  return messages.length > max ? messages.slice(-max) : messages;
}
/** An assistant turn that produced neither text nor tool calls (timeout, abort, empty reply). */
function isEmptyAssistant(m) {
  return (
    m.role === 'assistant' && !m.parts.some((p) => (p.type === 'text' && p.text.trim()) || p.type.startsWith('tool-'))
  );
}
export async function saveConversation(convId, userId, messages, firstUserText) {
  // Don't store empty answers: after a reload they would look like an answer still loading.
  const update = { messages: messages.filter((m) => !isEmptyAssistant(m)) };
  if (firstUserText && messages.filter((m) => m.role === 'user').length === 1) {
    update.title = firstUserText.replace(/\s+/g, ' ').slice(0, 60);
  }
  await Conversation.updateOne({ _id: convId, userId }, update);
}
/** Error text that is safe & useful to show the user inside the chat stream. */
export function friendlyStreamError(error) {
  console.error('Stream error:', error);
  if (error instanceof HttpError) return error.message;
  return describeAiError(error)?.message ?? 'Something went wrong while generating the answer. Please retry.';
}
/**
 * Abort signal for one AI turn: stops generating (and spending quota) when the
 * user closes the page, and gives up after 60 seconds so a
 * rate-limited request ends with a clear error instead of loading forever.
 */
export const AI_TURN_TIMEOUT_MS = 60_000;
export function turnSignal(res) {
  const disconnected = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) disconnected.abort();
  });
  return AbortSignal.any([disconnected.signal, AbortSignal.timeout(AI_TURN_TIMEOUT_MS)]);
}
export function resolveToday(clientToday) {
  const server = new Date();
  const serverToday = server.toISOString().slice(0, 10);
  if (!clientToday) return serverToday;
  // Accept the browser's local date if it is within a day of the server's (timezones).
  const diff = Math.abs(new Date(`${clientToday}T12:00:00Z`).getTime() - server.getTime());
  return diff <= 36 * 60 * 60 * 1000 ? clientToday : serverToday;
}
