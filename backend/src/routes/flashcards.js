import { Router } from 'express';
import { z } from 'zod';
import { userOf } from '../middleware/auth.js';
import { notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { FlashcardDeck } from '../models/index.js';
import { generateFlashcards } from '../services/generators.js';
import { nextReview } from '../services/srs.js';
const router = Router();
const deckSummary = (d) => {
  const now = Date.now();
  return {
    _id: d._id,
    title: d.title,
    topic: d.topic,
    documentId: d.documentId,
    createdAt: d.createdAt,
    total: d.cards.length,
    due: d.cards.filter((c) => new Date(c.dueAt).getTime() <= now).length,
    mastered: d.cards.filter((c) => c.box >= 4).length,
  };
};
router.get('/', async (req, res) => {
  const decks = await FlashcardDeck.find({ userId: userOf(req).oid })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ decks: decks.map(deckSummary) });
});
const GenerateBody = z.object({
  documentId: z.string(),
  topic: z.string().trim().max(120).nullable().optional(),
  count: z.number().int().min(3).max(25).default(10),
});
router.post('/generate', aiLimiter, async (req, res) => {
  const body = parseBody(GenerateBody, req.body);
  toObjectId(body.documentId, 'Document');
  const { deck, raw, usage } = await generateFlashcards(userOf(req).oid, body);
  // ?raw=1 returns the validated structured output exactly as the model produced it (for review/Q&A).
  res.status(201).json({ deck, ...(req.query.raw ? { raw, usage } : {}) });
});
router.get('/:id', async (req, res) => {
  const deck = await FlashcardDeck.findOne({ _id: toObjectId(req.params.id, 'Deck'), userId: userOf(req).oid }).lean();
  if (!deck) throw notFound('Deck');
  res.json({ deck, summary: deckSummary(deck) });
});
const ReviewBody = z.object({ result: z.enum(['known', 'again']) });
router.patch('/:deckId/cards/:cardId', async (req, res) => {
  const { result } = parseBody(ReviewBody, req.body);
  const user = userOf(req);
  const deck = await FlashcardDeck.findOne({ _id: toObjectId(req.params.deckId, 'Deck'), userId: user.oid });
  if (!deck) throw notFound('Deck');
  const card = deck.cards.id(toObjectId(req.params.cardId, 'Card'));
  if (!card) throw notFound('Card');
  const next = nextReview(card.box, result);
  card.box = next.box;
  card.dueAt = next.dueAt;
  card.lastReviewedAt = new Date();
  await deck.save();
  res.json({ card });
});
router.post('/:id/reset', async (req, res) => {
  const deck = await FlashcardDeck.findOne({ _id: toObjectId(req.params.id, 'Deck'), userId: userOf(req).oid });
  if (!deck) throw notFound('Deck');
  for (const c of deck.cards) {
    c.box = 1;
    c.dueAt = new Date();
  }
  await deck.save();
  res.json({ ok: true });
});
router.delete('/:id', async (req, res) => {
  const r = await FlashcardDeck.deleteOne({ _id: toObjectId(req.params.id, 'Deck'), userId: userOf(req).oid });
  if (!r.deletedCount) throw notFound('Deck');
  res.json({ ok: true });
});
export default router;
