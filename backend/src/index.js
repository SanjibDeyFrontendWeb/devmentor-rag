import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { connectDB } from './db.js';
import { requireAuth } from './middleware/auth.js';
import { apiNotFound, errorHandler } from './middleware/errors.js';
import { aiLimiter } from './middleware/rateLimit.js';
import agentRoutes from './routes/agent.js';
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import conversationRoutes from './routes/conversations.js';
import documentRoutes from './routes/documents.js';
import flashcardRoutes from './routes/flashcards.js';
import quizRoutes from './routes/quizzes.js';
import taskRoutes from './routes/tasks.js';
import voiceRoutes from './routes/voice.js';
import { aiStatus } from './services/ai.js';
const app = express();
app.set('trust proxy', 1); // behind Render/Railway's proxy → correct req.ip for rate limits
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'media-src': ["'self'", 'blob:'],
        'img-src': ["'self'", 'data:', 'blob:'],
      },
    },
  }),
);
if (config.FRONTEND_ORIGIN) {
  app.use(cors({ origin: config.FRONTEND_ORIGIN, credentials: true }));
}
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
/* ----------------------------------------------------------- Public */
app.get('/api/health', (_req, res) => res.json({ ok: true, ai: aiStatus() }));
app.use('/api/auth', authRoutes);
/* -------------------------------------------------------- Protected */
app.use('/api', requireAuth);
app.use('/api/documents', documentRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/chat', aiLimiter, chatRoutes);
app.use('/api/agent', aiLimiter, agentRoutes);
app.use('/api/voice', aiLimiter, voiceRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api', apiNotFound);
/* ---------------------------------- Production: serve the built frontend (SPA) */
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
if (existsSync(frontendDist)) {
  app.use(express.static(frontendDist, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
}
app.use(errorHandler);
await connectDB();
app.listen(config.PORT, () => {
  const ai = aiStatus();
  console.log(`🚀 DevMentor API on http://localhost:${config.PORT}`);
  console.log(
    `   provider=${ai.provider} model=${ai.model} vectorStore=${ai.vectorStore} chat=${ai.chat} embeddings=${ai.embeddings} voice=${ai.voice} tts=${ai.tts}`,
  );
});
