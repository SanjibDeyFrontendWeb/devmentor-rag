import { tool } from 'ai';
import mongoose from 'mongoose';
import { z } from 'zod';
import { DocumentModel, StudyTask } from '../models/index.js';
import { generateQuiz } from './generators.js';
const DateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .describe('Calendar date in YYYY-MM-DD format');
const TaskType = z.enum(['read', 'practice', 'quiz', 'build', 'review']);
/** Errors thrown here are returned to the model as tool errors (and shown in the UI). */
class ToolError extends Error {}
function assertValidDate(date, today) {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) {
    throw new ToolError(`"${date}" is not a real calendar date. Use YYYY-MM-DD.`);
  }
  if (date < today)
    throw new ToolError(`Date ${date} is in the past. Today is ${today}; choose today or a later date.`);
}
function assertTaskId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ToolError(`Task "${id}" not found. Call get_schedule to get valid task ids.`);
  }
}
const serializeTask = (t) => ({
  id: String(t._id),
  title: t.title,
  date: t.date,
  type: t.type,
  topic: t.topic,
  status: t.status,
  durationMinutes: t.durationMinutes,
  description: t.description ?? '',
});
/**
 * Tools are built per request so each one is bound to the logged-in user.
 * The model can never pass a userId — isolation is enforced here, not in the prompt.
 */
export function buildAgentTools(userId, today) {
  return {
    list_documents: tool({
      description:
        "List the user's uploaded study documents (id, title, pages, status). Call this before planning so tasks can reference real material.",
      inputSchema: z.object({}),
      execute: async () => {
        const docs = await DocumentModel.find({ userId }).sort({ createdAt: -1 }).lean();
        return docs.map((d) => ({ id: String(d._id), title: d.title, pages: d.pageCount, status: d.status }));
      },
    }),
    get_schedule: tool({
      description:
        "Get the user's study tasks, optionally between two dates (inclusive). Use it to see existing tasks, find task ids before updating/deleting, and avoid double-booking.",
      inputSchema: z.object({
        from: DateString.nullable().describe('Start date (inclusive) or null for no lower bound'),
        to: DateString.nullable().describe('End date (inclusive) or null for no upper bound'),
      }),
      execute: async ({ from, to }) => {
        const filter = { userId };
        if (from || to) filter.date = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
        const tasks = await StudyTask.find(filter).sort({ date: 1, createdAt: 1 }).limit(200).lean();
        return { count: tasks.length, tasks: tasks.map(serializeTask) };
      },
    }),
    create_study_task: tool({
      description:
        'Create ONE dated study task in the roadmap. Call once per task; for a multi-day plan call it several times (in parallel is fine).',
      inputSchema: z.object({
        title: z.string().min(3).max(160).describe('Short actionable title, e.g. "Goroutines & the go keyword"'),
        description: z.string().max(2000).describe('What to do, including a concrete practice exercise'),
        topic: z.string().max(60).describe('Topic label, 1-3 words'),
        type: TaskType,
        date: DateString,
        durationMinutes: z.number().int().min(10).max(480),
        documentId: z.string().nullable().describe('Id of the related document from list_documents, or null'),
      }),
      execute: async (input) => {
        assertValidDate(input.date, today);
        let documentId = null;
        if (input.documentId) {
          const doc = mongoose.isValidObjectId(input.documentId)
            ? await DocumentModel.exists({ _id: input.documentId, userId })
            : null;
          if (!doc)
            throw new ToolError(`Document "${input.documentId}" not found. Use an id from list_documents or null.`);
          documentId = new mongoose.Types.ObjectId(input.documentId);
        }
        const task = await StudyTask.create({ ...input, documentId, userId, createdBy: 'agent' });
        return { created: serializeTask(task) };
      },
    }),
    update_task: tool({
      description:
        'Update an existing task (reschedule, rename, change duration, mark done/todo). Only pass the fields to change; use null for fields to keep.',
      inputSchema: z.object({
        taskId: z.string().describe('Task id from get_schedule'),
        title: z.string().min(3).max(160).nullable(),
        description: z.string().max(2000).nullable(),
        date: DateString.nullable(),
        durationMinutes: z.number().int().min(10).max(480).nullable(),
        status: z.enum(['todo', 'done']).nullable(),
      }),
      execute: async ({ taskId, ...fields }) => {
        assertTaskId(taskId);
        if (fields.date) assertValidDate(fields.date, today);
        const update = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null && v !== undefined));
        if (!Object.keys(update).length) throw new ToolError('Nothing to update: pass at least one non-null field.');
        const task = await StudyTask.findOneAndUpdate({ _id: taskId, userId }, update, { new: true }).lean();
        if (!task) throw new ToolError(`Task "${taskId}" not found. Call get_schedule to get valid task ids.`);
        return { updated: serializeTask(task) };
      },
    }),
    delete_task: tool({
      description: 'Delete a task by id.',
      inputSchema: z.object({ taskId: z.string().describe('Task id from get_schedule') }),
      execute: async ({ taskId }) => {
        assertTaskId(taskId);
        const res = await StudyTask.deleteOne({ _id: taskId, userId });
        if (!res.deletedCount)
          throw new ToolError(`Task "${taskId}" not found. Call get_schedule to get valid task ids.`);
        return { deleted: taskId };
      },
    }),
    generate_quiz: tool({
      description:
        "Generate a multiple-choice quiz (5-10 questions) from one of the user's documents, optionally focused on a topic. Slow and costs tokens — only call when the user wants a quiz.",
      inputSchema: z.object({
        documentId: z.string().describe('Document id from list_documents'),
        topic: z.string().nullable(),
        count: z.number().int().min(5).max(10),
      }),
      execute: async ({ documentId, topic, count }) => {
        if (!mongoose.isValidObjectId(documentId)) throw new ToolError(`Document "${documentId}" not found.`);
        try {
          const { quiz } = await generateQuiz(userId, { documentId, topic, count });
          return { quizId: String(quiz._id), title: quiz.title, questions: quiz.questions.length };
        } catch (err) {
          throw new ToolError(err instanceof Error ? err.message : 'Quiz generation failed');
        }
      },
    }),
  };
}
