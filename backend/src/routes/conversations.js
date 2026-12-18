import { Router } from 'express';
import { z } from 'zod';
import { userOf } from '../middleware/auth.js';
import { notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { Conversation, DocumentModel } from '../models/index.js';
const router = Router();
router.get('/', async (req, res) => {
  const kind = req.query.kind === 'agent' ? 'agent' : 'chat';
  const list = await Conversation.find({ userId: userOf(req).oid, kind })
    .sort({ updatedAt: -1 })
    .limit(100)
    .select('title kind documentId updatedAt createdAt')
    .lean();
  res.json({ conversations: list });
});
const CreateBody = z.object({
  kind: z.enum(['chat', 'agent']).default('chat'),
  documentId: z.string().nullable().optional(),
});
router.post('/', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(CreateBody, req.body ?? {});
  let documentId = null;
  if (body.documentId) {
    documentId = toObjectId(body.documentId, 'Document');
    if (!(await DocumentModel.exists({ _id: documentId, userId: user.oid }))) throw notFound('Document');
  }
  const conv = await Conversation.create({
    userId: user.oid,
    kind: body.kind,
    documentId,
    title: body.kind === 'agent' ? 'Study plan session' : 'New conversation',
  });
  res.status(201).json({ conversation: conv });
});
router.get('/:id', async (req, res) => {
  const conv = await Conversation.findOne({
    _id: toObjectId(req.params.id, 'Conversation'),
    userId: userOf(req).oid,
  }).lean();
  if (!conv) throw notFound('Conversation');
  res.json({ conversation: conv });
});
router.patch('/:id', async (req, res) => {
  const body = parseBody(z.object({ title: z.string().trim().min(1).max(100) }), req.body);
  const conv = await Conversation.findOneAndUpdate(
    { _id: toObjectId(req.params.id, 'Conversation'), userId: userOf(req).oid },
    { title: body.title },
    { new: true },
  ).lean();
  if (!conv) throw notFound('Conversation');
  res.json({ conversation: conv });
});
router.delete('/:id', async (req, res) => {
  const r = await Conversation.deleteOne({ _id: toObjectId(req.params.id, 'Conversation'), userId: userOf(req).oid });
  if (!r.deletedCount) throw notFound('Conversation');
  res.json({ ok: true });
});
export default router;
