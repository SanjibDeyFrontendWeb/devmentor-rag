import { Router } from 'express';
import { z } from 'zod';
import { userOf } from '../middleware/auth.js';
import { HttpError, notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { Quiz, QuizAttempt } from '../models/index.js';
import { generateQuiz } from '../services/generators.js';
const router = Router();
router.get('/', async (req, res) => {
  const user = userOf(req);
  const quizzes = await Quiz.find({ userId: user.oid }).sort({ createdAt: -1 }).lean();
  const attempts = await QuizAttempt.find({ userId: user.oid }).sort({ createdAt: -1 }).lean();
  res.json({
    quizzes: quizzes.map((q) => {
      const mine = attempts.filter((a) => String(a.quizId) === String(q._id));
      return {
        _id: q._id,
        title: q.title,
        topic: q.topic,
        documentId: q.documentId,
        createdAt: q.createdAt,
        questionCount: q.questions.length,
        attempts: mine.length,
        bestScore: mine.length ? Math.max(...mine.map((a) => a.score)) : null,
      };
    }),
  });
});
const GenerateBody = z.object({
  documentId: z.string(),
  topic: z.string().trim().max(120).nullable().optional(),
  count: z.number().int().min(5).max(10).default(5),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('mixed'),
});
router.post('/generate', aiLimiter, async (req, res) => {
  const body = parseBody(GenerateBody, req.body);
  toObjectId(body.documentId, 'Document');
  const { quiz, raw, usage } = await generateQuiz(userOf(req).oid, body);
  res.status(201).json({ quizId: quiz._id, ...(req.query.raw ? { raw, usage } : {}) });
});
/** Attempt history across all quizzes + weak-topic detection. */
router.get('/attempts/history', async (req, res) => {
  const user = userOf(req);
  const attempts = await QuizAttempt.find({ userId: user.oid })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate({ path: 'quizId', select: 'title', match: { userId: user.oid } })
    .lean();
  const topicTotals = {};
  for (const a of attempts) {
    for (const [topic, t] of Object.entries(a.perTopic ?? {})) {
      topicTotals[topic] ??= { correct: 0, total: 0 };
      topicTotals[topic].correct += t.correct;
      topicTotals[topic].total += t.total;
    }
  }
  const topics = Object.entries(topicTotals)
    .map(([topic, t]) => ({ topic, ...t, accuracy: t.total ? t.correct / t.total : 0 }))
    .sort((a, b) => a.accuracy - b.accuracy);
  res.json({
    attempts: attempts.map((a) => ({
      _id: a._id,
      quizId: a.quizId?._id ?? null,
      quizTitle: a.quizId?.title ?? 'Deleted quiz',
      score: a.score,
      total: a.total,
      createdAt: a.createdAt,
    })),
    topics,
    weakTopics: topics.filter((t) => t.total >= 2 && t.accuracy < 0.6).map((t) => t.topic),
  });
});
/** While taking a quiz the client never receives the answers. */
router.get('/:id', async (req, res) => {
  const quiz = await Quiz.findOne({ _id: toObjectId(req.params.id, 'Quiz'), userId: userOf(req).oid }).lean();
  if (!quiz) throw notFound('Quiz');
  res.json({
    quiz: {
      _id: quiz._id,
      title: quiz.title,
      topic: quiz.topic,
      documentId: quiz.documentId,
      questions: quiz.questions.map(({ type, question, codeSnippet, options, topic, difficulty }) => ({
        type,
        question,
        codeSnippet,
        options,
        topic,
        difficulty,
      })),
    },
  });
});
const AttemptBody = z.object({ answers: z.array(z.number().int().min(-1).max(3)) });
/** Scored on the server — the client can't fake a score. */
router.post('/:id/attempts', async (req, res) => {
  const user = userOf(req);
  const quiz = await Quiz.findOne({ _id: toObjectId(req.params.id, 'Quiz'), userId: user.oid }).lean();
  if (!quiz) throw notFound('Quiz');
  const { answers } = parseBody(AttemptBody, req.body);
  if (answers.length !== quiz.questions.length) {
    throw new HttpError(400, `Expected ${quiz.questions.length} answers`, 'VALIDATION_ERROR');
  }
  const perTopic = {};
  let score = 0;
  const results = quiz.questions.map((q, i) => {
    const correct = answers[i] === q.correctIndex;
    if (correct) score++;
    perTopic[q.topic] ??= { correct: 0, total: 0 };
    perTopic[q.topic].total++;
    if (correct) perTopic[q.topic].correct++;
    return { ...q, selectedIndex: answers[i], correct };
  });
  const attempt = await QuizAttempt.create({
    userId: user.oid,
    quizId: quiz._id,
    answers,
    score,
    total: quiz.questions.length,
    perTopic,
  });
  res.status(201).json({ attempt: { _id: attempt._id, score, total: attempt.total, perTopic }, results });
});
router.delete('/:id', async (req, res) => {
  const user = userOf(req);
  const id = toObjectId(req.params.id, 'Quiz');
  const r = await Quiz.deleteOne({ _id: id, userId: user.oid });
  if (!r.deletedCount) throw notFound('Quiz');
  await QuizAttempt.deleteMany({ userId: user.oid, quizId: id });
  res.json({ ok: true });
});
export default router;
