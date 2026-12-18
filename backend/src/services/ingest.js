import { embedMany } from 'ai';
import { extractText, getDocumentProxy } from 'unpdf';
import { config } from '../config.js';
import { Chunk, DocumentModel } from '../models/index.js';
import { embeddingModel, embeddingOptions } from './ai.js';
import { chunkPages } from './chunker.js';
import { vectorStore } from './vectorStore.js';
export async function readPdfPages(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  return { totalPages, pages: text.map((t, i) => ({ page: i + 1, text: t })) };
}
/**
 * The ingestion pipeline: PDF → per-page text → chunks → embeddings → vector store.
 * Runs in the background after the upload request has already returned 202,
 * and records progress on the Document so the UI can poll it.
 */
export async function ingestDocument(userId, documentId, buffer) {
  try {
    const { totalPages, pages } = await readPdfPages(buffer);
    if (totalPages > config.upload.maxPages) {
      throw new Error(`PDF has ${totalPages} pages; the limit is ${config.upload.maxPages}.`);
    }
    const chunks = chunkPages(pages, config.rag.chunkSize, config.rag.chunkOverlap);
    if (chunks.length === 0) {
      throw new Error('No selectable text found. Is this a scanned PDF? Try a text-based PDF.');
    }
    // 1. Save chunk text (source of truth for citations & sampling)
    const saved = await Chunk.insertMany(
      chunks.map((c) => ({ userId, documentId, page: c.page, index: c.index, text: c.text })),
    );
    // 2. Embed in batches (the SDK splits by the provider's per-call limit)
    const { embeddings } = await embedMany({
      model: embeddingModel(),
      values: chunks.map((c) => c.text),
      maxParallelCalls: 3,
      providerOptions: embeddingOptions('document'),
    });
    // 3. Store vectors
    await vectorStore.upsert(
      userId,
      saved.map((doc, i) => ({
        chunk: { id: String(doc._id), documentId: String(documentId), page: doc.page, text: doc.text },
        embedding: embeddings[i],
      })),
    );
    await DocumentModel.updateOne(
      { _id: documentId, userId },
      { status: 'ready', pageCount: totalPages, chunkCount: chunks.length, $unset: { error: 1 } },
    );
    console.log(`📄 Ingested ${documentId}: ${totalPages} pages → ${chunks.length} chunks`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process document';
    console.error(`Ingestion failed for ${documentId}:`, err);
    await Chunk.deleteMany({ userId, documentId });
    await DocumentModel.updateOne({ _id: documentId, userId }, { status: 'failed', error: message });
  }
}
export async function deleteDocumentData(userId, documentId) {
  await vectorStore.deleteDocument(userId, String(documentId)).catch((e) => console.error('Vector delete failed', e));
  await Chunk.deleteMany({ userId, documentId });
}
