import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
const message = (msg) => ({ error: { message: msg, code: 'RATE_LIMITED' } });
// Authenticated limiters key by user id (fair per account, not per shared IP).
const byUser = (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? 'unknown');
/** Every endpoint that calls a paid model. */
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: message('You are sending AI requests too quickly. Please wait a minute.'),
});
/** Uploads are expensive (embedding every page). */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: message('Upload limit reached (15 per hour). Try again later.'),
});
/**
 * Brute-force protection for login/register. Keyed by IP + email: behind the
 * Vercel proxy many visitors can share one IP, so an IP-only key would let one
 * busy minute lock everyone out, while guessing one account's password is still capped.
 */
const byIpAndEmail = (req) =>
  `${ipKeyGenerator(req.ip ?? 'unknown')}:${String(req.body?.email ?? '').trim().toLowerCase()}`;
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byIpAndEmail,
  message: message('Too many attempts. Please try again in 15 minutes.'),
});
