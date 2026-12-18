import { z } from 'zod';
/**
 * Zod schemas for AI structured output.
 * `.nullable()` (not `.optional()`) keeps every field required, which strict
 * structured-output modes need. The SDK validates the model's JSON against
 * these before we ever touch it.
 */
export const FlashcardSchema = z.object({
  front: z.string().min(3).describe('Question or prompt shown on the front of the card'),
  back: z.string().min(1).describe('Concise answer, 1-3 sentences'),
  codeSnippet: z.string().nullable().describe('Short code example (<= 12 lines) or null'),
  tag: z.string().describe('Short topic label, 1-3 words'),
  page: z.number().int().nullable().describe('Page number of the source excerpt'),
});
export const FlashcardDeckSchema = z.object({
  title: z.string().describe('Short deck title'),
  cards: z.array(FlashcardSchema).min(3).max(30),
});
export const QuizQuestionSchema = z.object({
  type: z.enum(['concept', 'code']),
  question: z.string().min(5),
  codeSnippet: z.string().nullable().describe('Required for "code" questions, null for "concept"'),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(10),
  topic: z.string().describe('Short topic label, 1-3 words'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});
export const QuizSchema = z.object({
  title: z.string(),
  questions: z.array(QuizQuestionSchema).min(5).max(10),
});
