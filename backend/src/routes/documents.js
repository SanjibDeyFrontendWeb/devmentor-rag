import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { userOf } from '../middleware/auth.js';
import { HttpError, notFound, toObjectId } from '../middleware/errors.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { Conversation, DocumentModel, FlashcardDeck, Quiz, QuizAttempt } from '../models/index.js';
import { aiStatus } from '../services/ai.js';
import { deleteDocumentData, ingestDocument } from '../services/ingest.js';
const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf' || !file.originalname.toLowerCase().endsWith('.pdf')) {
      return cb(new HttpError(415, 'Only PDF files are supported', 'UNSUPPORTED_TYPE'));
    }
    cb(null, true);
  },
});
router.get('/', async (req, res) => {
  const docs = await DocumentModel.find({ userId: userOf(req).oid })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ documents: docs });
});
router.get('/:id', async (req, res) => {
  const doc = await DocumentModel.findOne({
    _id: toObjectId(req.params.id, 'Document'),
    userId: userOf(req).oid,
  }).lean();
  if (!doc) throw notFound('Document');
  res.json({ document: doc });
});
router.post('/', uploadLimiter, upload.single('file'), async (req, res) => {
  const user = userOf(req);
  if (!aiStatus().embeddings)
    throw new HttpError(
      503,
      `Uploads need ${config.AI_PROVIDER === 'gemini' ? 'GOOGLE_GENERATIVE_AI_API_KEY' : 'OPENAI_API_KEY'} for embeddings`,
      'AI_NOT_CONFIGURED',
    );
  const file = req.file;
  if (!file) throw new HttpError(400, 'Attach a PDF in the "file" field', 'NO_FILE');
  // Don't trust the extension or the browser's mimetype: check the PDF magic bytes.
  if (file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new HttpError(415, 'This file is not a valid PDF', 'UNSUPPORTED_TYPE');
  }
  const title =
    (typeof req.body?.title === 'string' && req.body.title.trim()) || file.originalname.replace(/\.pdf$/i, '');
  const doc = await DocumentModel.create({
    userId: user.oid,
    title: title.slice(0, 120),
    filename: file.originalname.slice(0, 200),
    sizeBytes: file.size,
    status: 'processing',
  });
  // Respond immediately; ingestion continues in the background and the UI polls status.
  res.status(202).json({ document: doc });
  void ingestDocument(user.oid, doc._id, file.buffer);
});
router.delete('/:id', async (req, res) => {
  const user = userOf(req);
  const id = toObjectId(req.params.id, 'Document');
  const doc = await DocumentModel.findOneAndDelete({ _id: id, userId: user.oid });
  if (!doc) throw notFound('Document');
  await deleteDocumentData(user.oid, id);
  // Cascade: things generated from this document
  const quizzes = await Quiz.find({ userId: user.oid, documentId: id }).select('_id').lean();
  await QuizAttempt.deleteMany({ userId: user.oid, quizId: { $in: quizzes.map((q) => q._id) } });
  await Promise.all([
    Quiz.deleteMany({ userId: user.oid, documentId: id }),
    FlashcardDeck.deleteMany({ userId: user.oid, documentId: id }),
    Conversation.updateMany({ userId: user.oid, documentId: id }, { documentId: null }),
  ]);
  res.json({ ok: true });
});
export default router;
