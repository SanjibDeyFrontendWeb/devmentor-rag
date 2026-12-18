import { embed } from 'ai';
import { config } from '../config.js';
import { Chunk, DocumentModel } from '../models/index.js';
import { embeddingModel, embeddingOptions } from './ai.js';
import { vectorStore } from './vectorStore.js';
const STOPWORDS = new Set(
  'a an and are as at be by can do does for from how i in is it of on or that the this to what when where which why with you your'.split(
    ' ',
  ),
);
const tokenize = (s) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9_.$#+-]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
/** Share of query keywords that literally appear in the chunk (helps exact API names). */
function keywordScore(queryTerms, text) {
  if (!queryTerms.length) return 0;
  const lower = text.toLowerCase();
  return queryTerms.filter((t) => lower.includes(t)).length / queryTerms.length;
}
/**
 * Hybrid retrieval:
 *   1. embed the question, take the top `candidateK` chunks by cosine
 *   2. re-rank with 0.8·cosine + 0.2·keyword overlap
 *   3. keep the top `topK` that clear the relevance threshold
 */
export async function retrieve(userId, question, opts = {}) {
  const { embedding } = await embed({
    model: embeddingModel(),
    value: question,
    providerOptions: embeddingOptions('query'),
  });
  const candidates = await vectorStore.query(userId, embedding, {
    documentId: opts.documentId,
    k: config.rag.candidateK,
  });
  const terms = [...new Set(tokenize(question))];
  const reranked = candidates
    .filter((c) => c.score >= config.rag.minScore)
    .map((c) => ({ ...c, hybrid: 0.8 * c.score + 0.2 * keywordScore(terms, c.text) }))
    .sort((a, b) => b.hybrid - a.hybrid)
    .slice(0, opts.topK ?? config.rag.topK);
  return toCitations(userId, reranked);
}
async function toCitations(userId, chunks) {
  if (!chunks.length) return [];
  const docIds = [...new Set(chunks.map((c) => c.documentId))];
  // userId filter again: defence in depth, titles only for docs this user owns
  const docs = await DocumentModel.find({ _id: { $in: docIds }, userId })
    .select('title')
    .lean();
  const titles = new Map(docs.map((d) => [String(d._id), d.title]));
  return chunks
    .filter((c) => titles.has(c.documentId))
    .map((c, i) => ({
      n: i + 1,
      chunkId: c.id,
      documentId: c.documentId,
      documentTitle: titles.get(c.documentId),
      page: c.page,
      snippet: c.text,
      score: Math.round((c.hybrid ?? c.score) * 100) / 100,
    }));
}
/** Formats citations as the numbered SOURCES block the prompt refers to. */
export function formatSources(citations) {
  if (!citations.length) return 'SOURCES: (none — nothing in the library matched this question)';
  return [
    'SOURCES:',
    ...citations.map((c) => `[${c.n}] ${c.documentTitle} — page ${c.page}\n"""\n${c.snippet}\n"""`),
  ].join('\n\n');
}
/**
 * Material for flashcard / quiz generation.
 * With a topic: retrieve the most relevant chunks. Without: spread evenly
 * across the document so the deck covers the whole thing. Capped at 12 chunks
 * (~3.6k tokens) to control cost.
 */
export async function sampleMaterial(userId, documentId, topic, max = 12) {
  if (topic?.trim()) {
    const cites = await retrieve(userId, topic, { documentId, topK: max });
    if (cites.length >= 3) return cites;
  }
  const all = await Chunk.find({ userId, documentId }).sort({ index: 1 }).select('page text documentId').lean();
  const step = Math.max(1, Math.floor(all.length / max));
  const picked = all.filter((_, i) => i % step === 0).slice(0, max);
  return toCitations(
    userId,
    picked.map((c) => ({ id: String(c._id), documentId: String(c.documentId), page: c.page, text: c.text, score: 1 })),
  );
}
