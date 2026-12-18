import { Router } from 'express';
import { z } from 'zod';
import { userOf } from '../middleware/auth.js';
import { notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { DocumentModel, StudyTask } from '../models/index.js';
/** Plain CRUD for the study-plan dashboard. The agent writes the same collection. */
const router = Router();
const DateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const TaskFields = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().max(2000).default(''),
  topic: z.string().trim().max(60).default('general'),
  type: z.enum(['read', 'practice', 'quiz', 'build', 'review']).default('read'),
  date: DateString,
  durationMinutes: z.number().int().min(10).max(480).default(60),
  status: z.enum(['todo', 'done']).default('todo'),
  documentId: z.string().nullable().optional(),
});
// No defaults here: a PATCH must only touch the fields it sends.
const TaskUpdate = z
  .object({
    title: z.string().trim().min(3).max(160),
    description: z.string().max(2000),
    topic: z.string().trim().max(60),
    type: z.enum(['read', 'practice', 'quiz', 'build', 'review']),
    date: DateString,
    durationMinutes: z.number().int().min(10).max(480),
    status: z.enum(['todo', 'done']),
    documentId: z.string().nullable(),
  })
  .partial();
async function ownedDocId(userId, documentId) {
  if (!documentId) return null;
  const oid = toObjectId(documentId, 'Document');
  if (!(await DocumentModel.exists({ _id: oid, userId }))) throw notFound('Document');
  return oid;
}
router.get('/', async (req, res) => {
  const tasks = await StudyTask.find({ userId: userOf(req).oid })
    .sort({ date: 1, createdAt: 1 })
    .lean();
  res.json({ tasks });
});
router.post('/', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(TaskFields, req.body);
  const task = await StudyTask.create({
    ...body,
    documentId: await ownedDocId(user.oid, body.documentId),
    userId: user.oid,
    createdBy: 'user',
  });
  res.status(201).json({ task });
});
router.patch('/:id', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(TaskUpdate, req.body);
  const update = { ...body };
  if ('documentId' in body) update.documentId = await ownedDocId(user.oid, body.documentId);
  const task = await StudyTask.findOneAndUpdate({ _id: toObjectId(req.params.id, 'Task'), userId: user.oid }, update, {
    new: true,
    runValidators: true,
  }).lean();
  if (!task) throw notFound('Task');
  res.json({ task });
});
router.delete('/:id', async (req, res) => {
  const r = await StudyTask.deleteOne({ _id: toObjectId(req.params.id, 'Task'), userId: userOf(req).oid });
  if (!r.deletedCount) throw notFound('Task');
  res.json({ ok: true });
});
export default router;
