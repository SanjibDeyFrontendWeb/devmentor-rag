import {
  convertToModelMessages,
  createUIMessageStream,
  pipeUIMessageStreamToResponse,
  streamText,
  toUIMessageStream,
} from 'ai';
import { Router } from 'express';
import { userOf } from '../middleware/auth.js';
import { notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { DocumentModel } from '../models/index.js';
import { CHAT_SYSTEM } from '../prompts.js';
import { chatModel, effort, MAX_RETRIES } from '../services/ai.js';
import {
  friendlyStreamError,
  loadTurn,
  saveConversation,
  textOf,
  trimHistory,
  TurnBody,
  turnSignal,
} from '../services/conversation.js';
import { formatSources, retrieve } from '../services/rag.js';
const router = Router();
router.post('/', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(TurnBody, req.body);
  const model = chatModel(); // throws 503 early if AI isn't configured
  let documentId;
  if (body.documentId) {
    const oid = toObjectId(body.documentId, 'Document');
    if (!(await DocumentModel.exists({ _id: oid, userId: user.oid }))) throw notFound('Document');
    documentId = String(oid);
  }
  const { conv, messages } = await loadTurn(user.oid, body, 'chat');
  const question = textOf(messages[messages.length - 1]);
  // Follow-ups like "show me an example" need the previous question for good retrieval.
  const userTexts = messages.filter((m) => m.role === 'user').map(textOf);
  const retrievalQuery = userTexts.slice(-2).join('\n');
  const citations = await retrieve(user.oid, retrievalQuery, { documentId });
  if (documentId !== String(conv.documentId ?? '')) {
    conv.documentId = documentId ? toObjectId(documentId) : null;
    await conv.save();
  }
  const abortSignal = turnSignal(res);
  const stream = createUIMessageStream({
    originalMessages: messages,
    execute: async ({ writer }) => {
      writer.write({ type: 'start' });
      // Sources go out first, so the UI can show them while the answer streams.
      writer.write({ type: 'data-citations', id: 'citations', data: citations });
      const result = streamText({
        model,
        maxRetries: MAX_RETRIES,
        abortSignal,
        instructions: `${CHAT_SYSTEM}\n\n${formatSources(citations)}`,
        messages: await convertToModelMessages(trimHistory(messages)),
        maxOutputTokens: 1500,
        providerOptions: effort('low'),
      });
      writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false, onError: friendlyStreamError }));
    },
    onError: friendlyStreamError,
    onEnd: async ({ messages: finalMessages }) => {
      await saveConversation(conv._id, user.oid, finalMessages, question).catch((e) =>
        console.error('Failed to save conversation', e),
      );
    },
  });
  pipeUIMessageStreamToResponse({ response: res, stream });
});
export default router;
