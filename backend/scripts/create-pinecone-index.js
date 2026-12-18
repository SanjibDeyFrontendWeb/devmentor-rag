/**
 * Creates the Pinecone index this app expects (run once):
 *   node --env-file=.env scripts/create-pinecone-index.js
 *
 * The app embeds text itself (Gemini / OpenAI, 1536 dims) and upserts raw
 * vectors, so the index is a plain dense index: no Pinecone-hosted model.
 */
import { Pinecone } from '@pinecone-database/pinecone';

const apiKey = process.env.PINECONE_API_KEY?.trim();
const name = process.env.PINECONE_INDEX?.trim() || 'devmentor';
if (!apiKey) {
  console.error('Set PINECONE_API_KEY in backend/.env first.');
  process.exit(1);
}

const pc = new Pinecone({ apiKey });
const existing = (await pc.listIndexes()).indexes?.find((i) => i.name === name);

if (existing) {
  console.log(`Index "${name}" already exists: dimension=${existing.dimension} metric=${existing.metric}`);
  if (existing.dimension !== 1536 || existing.metric !== 'cosine') {
    console.error('It must be dimension 1536 and metric cosine. Delete it in the Pinecone console and run this again.');
    process.exit(1);
  }
} else {
  console.log(`Creating index "${name}" (1536 dims, cosine, serverless aws/us-east-1)…`);
  await pc.createIndex({
    name,
    dimension: 1536,
    metric: 'cosine',
    spec: { serverless: { cloud: 'aws', region: 'us-east-1' } },
    waitUntilReady: true,
  });
  console.log('Ready.');
}
