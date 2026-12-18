import { Pinecone } from '@pinecone-database/pinecone';
import { cosineSimilarity } from 'ai';
import { config } from '../config.js';
import { Chunk } from '../models/index.js';
/* ----------------------------------------------------------- Mongo (dev) */
class MongoVectorStore {
  async upsert(_userId, items) {
    if (!items.length) return;
    await Chunk.bulkWrite(
      items.map(({ chunk, embedding }) => ({
        updateOne: { filter: { _id: chunk.id }, update: { $set: { embedding } } },
      })),
    );
  }
  async query(userId, embedding, opts) {
    // Brute-force cosine over this user's chunks. Fine up to ~50k chunks per user;
    // beyond that switch VECTOR_STORE=pinecone (ANN index).
    const filter = { userId };
    if (opts.documentId) filter.documentId = opts.documentId;
    const rows = await Chunk.find(filter).select('+embedding documentId page text').lean();
    return rows
      .filter((r) => Array.isArray(r.embedding) && r.embedding.length === embedding.length)
      .map((r) => ({
        id: String(r._id),
        documentId: String(r.documentId),
        page: r.page,
        text: r.text,
        score: cosineSimilarity(embedding, r.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, opts.k);
  }
  async deleteDocument() {
    // Embeddings live on the Chunk documents, which the caller deletes.
  }
}
/* ------------------------------------------------------- Pinecone (prod) */
class PineconeVectorStore {
  pc = new Pinecone({ apiKey: config.PINECONE_API_KEY });
  // One namespace per user = hard isolation at the index level.
  index(userId) {
    return this.pc.index({ name: config.PINECONE_INDEX, namespace: `user-${userId}` });
  }
  async upsert(userId, items) {
    const index = this.index(userId);
    for (let i = 0; i < items.length; i += 100) {
      await index.upsert({
        records: items.slice(i, i + 100).map(({ chunk, embedding }) => ({
          id: chunk.id,
          values: embedding,
          metadata: { documentId: chunk.documentId, page: chunk.page, text: chunk.text },
        })),
      });
    }
  }
  async query(userId, embedding, opts) {
    const res = await this.index(userId).query({
      vector: embedding,
      topK: opts.k,
      includeMetadata: true,
      filter: opts.documentId ? { documentId: { $eq: opts.documentId } } : undefined,
    });
    return (res.matches ?? []).map((m) => ({
      id: m.id,
      documentId: String(m.metadata?.documentId ?? ''),
      page: Number(m.metadata?.page ?? 0),
      text: String(m.metadata?.text ?? ''),
      score: m.score ?? 0,
    }));
  }
  async deleteDocument(userId, documentId) {
    await this.index(userId).deleteMany({ filter: { documentId: { $eq: documentId } } });
  }
}
export const vectorStore = config.VECTOR_STORE === 'pinecone' ? new PineconeVectorStore() : new MongoVectorStore();
