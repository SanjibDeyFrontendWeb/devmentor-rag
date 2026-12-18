import mongoose from 'mongoose';
import multer from 'multer';
import { describeAiError } from '../services/aiErrors.js';
export class HttpError extends Error {
  status;
  code;
  constructor(status, message, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const notFound = (what = 'Resource') => new HttpError(404, `${what} not found`, 'NOT_FOUND');
/** Parse an id param; anything that isn't a valid ObjectId is simply "not found". */
export function toObjectId(id, what = 'Resource') {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) throw notFound(what);
  return new mongoose.Types.ObjectId(id);
}
/** Validate req.body with a Zod schema and return typed data. */
export function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const msg = result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
    throw new HttpError(400, msg, 'VALIDATION_ERROR');
  }
  return result.data;
}
export const apiNotFound = (_req, res) => {
  res.status(404).json({ error: { message: 'Route not found', code: 'NOT_FOUND' } });
};
export const errorHandler = (err, _req, res, _next) => {
  if (res.headersSent) return; // a stream already started — nothing safe to send
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { message: err.message, code: err.code } });
    return;
  }
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    res.status(status).json({ error: { message: err.message, code: err.code } });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: { message: 'Request body too large', code: 'TOO_LARGE' } });
    return;
  }
  const ai = describeAiError(err);
  if (ai) {
    console.error('AI provider error:', err?.message ?? err);
    res.status(ai.status).json({ error: { message: ai.message, code: 'AI_PROVIDER_ERROR' } });
    return;
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: { message: 'Something went wrong on our side', code: 'INTERNAL' } });
};
