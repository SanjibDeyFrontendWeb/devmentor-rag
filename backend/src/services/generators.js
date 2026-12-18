import { generateText, NoObjectGeneratedError, Output } from 'ai';
import { HttpError, notFound } from '../middleware/errors.js';
import { DocumentModel, FlashcardDeck, Quiz } from '../models/index.js';
import { FLASHCARD_SYSTEM, QUIZ_SYSTEM } from '../prompts.js';
import { FlashcardDeckSchema, QuizSchema } from '../schemas/ai.js';
import { chatModel, effort, MAX_RETRIES } from './ai.js';
import { formatSources, sampleMaterial } from './rag.js';
async function readyDocument(userId, documentId) {
  const doc = await DocumentModel.findOne({ _id: documentId, userId }).lean();
  if (!doc) throw notFound('Document');
  if (doc.status !== 'ready')
    throw new HttpError(409, 'This document is still processing or failed to process', 'NOT_READY');
  return doc;
}
/** Turns SDK structured-output failures into a friendly 502. */
function wrapStructuredError(err) {
  if (NoObjectGeneratedError.isInstance(err)) {
    console.error('Structured output failed validation. Raw text:', err.text);
    throw new HttpError(502, 'The AI returned an invalid response. Please try again.', 'BAD_AI_OUTPUT');
  }
  throw err;
}
export async function generateFlashcards(userId, input) {
  const doc = await readyDocument(userId, input.documentId);
  const material = await sampleMaterial(userId, input.documentId, input.topic);
  if (!material.length)
    throw new HttpError(422, 'Not enough text in this document to create flashcards', 'NO_MATERIAL');
  const result = await generateText({
    model: chatModel(),
    maxRetries: MAX_RETRIES,
    instructions: FLASHCARD_SYSTEM,
    prompt: `Create exactly ${input.count} flashcards${input.topic ? ` focused on "${input.topic}"` : ''} from "${doc.title}".\n\n${formatSources(material)}`,
    output: Output.object({ schema: FlashcardDeckSchema }),
    maxOutputTokens: 6000,
    providerOptions: effort('medium'),
  }).catch(wrapStructuredError);
  const raw = result.output;
  const deck = await FlashcardDeck.create({
    userId,
    documentId: doc._id,
    title: raw.title || `${doc.title} flashcards`,
    topic: input.topic || null,
    cards: raw.cards.slice(0, input.count),
  });
  return { deck, raw, usage: result.totalUsage };
}
export async function generateQuiz(userId, input) {
  const doc = await readyDocument(userId, input.documentId);
  const material = await sampleMaterial(userId, input.documentId, input.topic);
  if (!material.length) throw new HttpError(422, 'Not enough text in this document to create a quiz', 'NO_MATERIAL');
  const result = await generateText({
    model: chatModel(),
    maxRetries: MAX_RETRIES,
    instructions: QUIZ_SYSTEM,
    prompt: `Write a quiz with exactly ${input.count} questions${input.topic ? ` about "${input.topic}"` : ''} from "${doc.title}". Difficulty: ${input.difficulty ?? 'mixed'}.\n\n${formatSources(material)}`,
    output: Output.object({ schema: QuizSchema }),
    maxOutputTokens: 8000,
    providerOptions: effort('medium'),
  }).catch(wrapStructuredError);
  const raw = result.output;
  const quiz = await Quiz.create({
    userId,
    documentId: doc._id,
    title: raw.title || `${doc.title} quiz`,
    topic: input.topic || null,
    questions: raw.questions,
  });
  return { quiz, raw, usage: result.totalUsage };
}
