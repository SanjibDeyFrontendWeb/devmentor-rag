import { z } from 'zod';
/**
 * All environment variables are validated once at boot.
 * A missing JWT secret or DB URI crashes immediately with a clear message
 * instead of failing later in a request.
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  FRONTEND_ORIGIN: z.string().optional(), // only if the frontend runs on another origin
  // anthropic = Claude + OpenAI (paid) · gemini = Gemini + Groq free tiers ($0 demo mode)
  AI_PROVIDER: z.enum(['anthropic', 'gemini']).default('anthropic'),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  CHAT_MODEL: z.string().optional(), // default depends on AI_PROVIDER
  // Free mode only: Groq model used when Gemini is out of quota, rejects the key or stays down
  FALLBACK_MODEL: z.string().optional(),
  VECTOR_STORE: z.enum(['mongo', 'pinecone']).default('mongo'),
  PINECONE_API_KEY: z.string().optional(),
  PINECONE_INDEX: z.string().default('devmentor'),
});
const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`   ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}
const env = parsed.data;
if (env.VECTOR_STORE === 'pinecone' && !env.PINECONE_API_KEY) {
  console.error('❌ VECTOR_STORE=pinecone requires PINECONE_API_KEY');
  process.exit(1);
}
export const config = {
  ...env,
  isProd: env.NODE_ENV === 'production',
  // Treat empty strings from .env as "not set"
  anthropicKey: env.ANTHROPIC_API_KEY?.trim() || undefined,
  openaiKey: env.OPENAI_API_KEY?.trim() || undefined,
  googleKey: env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() || undefined,
  groqKey: env.GROQ_API_KEY?.trim() || undefined,
  chatModel: env.CHAT_MODEL?.trim() || (env.AI_PROVIDER === 'gemini' ? 'gemini-3.5-flash-lite' : 'claude-opus-5-5'),
  fallbackModel: env.FALLBACK_MODEL?.trim() || 'openai/gpt-oss-120b',
  // RAG tuning — see PROJECT_PLAN.md §6 for the reasoning
  rag: {
    chunkSize: 1200,
    chunkOverlap: 200,
    candidateK: 20,
    topK: 6,
    minScore: 0.25,
    historyMessages: 12,
  },
  upload: {
    maxBytes: 15 * 1024 * 1024,
    maxPages: 300,
  },
};
