import {
  convertToModelMessages,
  createUIMessageStream,
  isStepCount,
  pipeUIMessageStreamToResponse,
  streamText,
  toUIMessageStream,
} from 'ai';
import { Router } from 'express';
import { userOf } from '../middleware/auth.js';
import { parseBody } from '../middleware/errors.js';
import { agentSystem } from '../prompts.js';
import { chatModel, effort, MAX_RETRIES } from '../services/ai.js';
import { buildAgentTools } from '../services/agentTools.js';
import {
  friendlyStreamError,
  loadTurn,
  resolveToday,
  saveConversation,
  textOf,
  trimHistory,
  TurnBody,
  turnSignal,
} from '../services/conversation.js';
const router = Router();
/**
 * Study-plan agent. The model decides which tools to call; the SDK runs the loop:
 * model → tool calls → tool results → model … until it answers or hits 12 steps.
 * Tool calls/results stream to the UI as `tool-<name>` parts (transparency).
 */
router.post('/', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(TurnBody, req.body);
  const model = chatModel();
  const today = resolveToday(body.today);
  const tools = buildAgentTools(user.oid, today);
  const { conv, messages } = await loadTurn(user.oid, body, 'agent');
  const firstText = textOf(messages[messages.length - 1]);
  const abortSignal = turnSignal(res);
  const stream = createUIMessageStream({
    originalMessages: messages,
    execute: async ({ writer }) => {
      const result = streamText({
        model,
        maxRetries: MAX_RETRIES,
        abortSignal,
        instructions: agentSystem(today),
        messages: await convertToModelMessages(trimHistory(messages), { tools }),
        tools,
        stopWhen: isStepCount(12),
        maxOutputTokens: 4000,
        providerOptions: effort('medium'),
      });
      writer.merge(toUIMessageStream({ stream: result.stream, onError: friendlyStreamError }));
    },
    onError: friendlyStreamError,
    onEnd: async ({ messages: finalMessages }) => {
      await saveConversation(conv._id, user.oid, finalMessages, firstText).catch((e) =>
        console.error('Failed to save agent conversation', e),
      );
    },
  });
  pipeUIMessageStreamToResponse({ response: res, stream });
});
export default router;
