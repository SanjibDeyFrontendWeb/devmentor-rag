import { generateSpeech, generateText, transcribe } from 'ai';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { userOf } from '../middleware/auth.js';
import { HttpError, notFound, parseBody, toObjectId } from '../middleware/errors.js';
import { DocumentModel } from '../models/index.js';
import { VOICE_SYSTEM } from '../prompts.js';
import { chatModel, effort, speechModel, transcriptionModel, MAX_RETRIES } from '../services/ai.js';
import { formatSources, retrieve } from '../services/rag.js';
const router = Router();
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }, // ~5 min of opus audio
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('audio/') && file.mimetype !== 'video/webm') {
      return cb(new HttpError(415, 'Upload an audio recording', 'UNSUPPORTED_TYPE'));
    }
    cb(null, true);
  },
});
/** 1. Speech → text (Whisper) */
router.post('/transcribe', audioUpload.single('audio'), async (req, res) => {
  if (!req.file?.buffer.length) throw new HttpError(400, 'No audio received', 'NO_AUDIO');
  const model = transcriptionModel();
  try {
    const { text } = await transcribe({ model, audio: req.file.buffer });
    if (!text.trim())
      throw new HttpError(422, "I couldn't hear anything. Try speaking a bit louder.", 'EMPTY_TRANSCRIPT');
    res.json({ text: text.trim() });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error('Transcription failed', err);
    throw new HttpError(502, 'Transcription failed. Please try again.', 'TRANSCRIPTION_FAILED');
  }
});
/** 2. Question → grounded, short, speakable answer */
const AnswerBody = z.object({
  question: z.string().trim().min(2).max(1000),
  documentId: z.string().nullable().optional(),
});
router.post('/answer', async (req, res) => {
  const user = userOf(req);
  const body = parseBody(AnswerBody, req.body);
  const model = chatModel();
  let documentId;
  if (body.documentId) {
    const oid = toObjectId(body.documentId, 'Document');
    if (!(await DocumentModel.exists({ _id: oid, userId: user.oid }))) throw notFound('Document');
    documentId = String(oid);
  }
  const citations = await retrieve(user.oid, body.question, { documentId, topK: 4 });
  const { text } = await generateText({
    model,
    maxRetries: MAX_RETRIES,
    instructions: `${VOICE_SYSTEM}\n\n${formatSources(citations)}`,
    prompt: body.question,
    maxOutputTokens: 400,
    providerOptions: effort('low'),
  });
  res.json({ answer: text.trim(), citations });
});
/** 3. Text → speech (MP3) */
const SpeakBody = z.object({ text: z.string().trim().min(1).max(1500) });
router.post('/speak', async (req, res) => {
  const { text } = parseBody(SpeakBody, req.body);
  const model = speechModel();
  try {
    const { audio } = await generateSpeech({
      model,
      maxRetries: MAX_RETRIES,
      text,
      voice: 'alloy',
      outputFormat: 'mp3',
      instructions:
        'Speak like a friendly senior engineer explaining a concept to a colleague. Clear and moderately paced.',
    });
    res.setHeader('Content-Type', audio.mediaType || 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.send(Buffer.from(audio.uint8Array));
  } catch (err) {
    console.error('TTS failed', err);
    throw new HttpError(502, 'Text-to-speech failed. You can still read the answer.', 'TTS_FAILED');
  }
});
export default router;
