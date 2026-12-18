import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { clearAuthCookie, requireAuth, setAuthCookie, userOf } from '../middleware/auth.js';
import { HttpError, parseBody } from '../middleware/errors.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { User } from '../models/index.js';
const router = Router();
const RegisterBody = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email: z.email('Enter a valid email').transform((e) => e.toLowerCase().trim()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});
const LoginBody = z.object({
  email: z.string().transform((e) => e.toLowerCase().trim()),
  password: z.string().min(1).max(128),
});
const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email });
router.post('/register', authLimiter, async (req, res) => {
  const body = parseBody(RegisterBody, req.body);
  if (await User.exists({ email: body.email })) {
    throw new HttpError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }
  const passwordHash = await bcrypt.hash(body.password, 12);
  const user = await User.create({ name: body.name, email: body.email, passwordHash });
  setAuthCookie(res, String(user._id));
  res.status(201).json({ user: publicUser(user) });
});
router.post('/login', authLimiter, async (req, res) => {
  const body = parseBody(LoginBody, req.body);
  const user = await User.findOne({ email: body.email }).select('+passwordHash');
  // Same message for "no user" and "wrong password" → no account enumeration.
  const ok = user ? await bcrypt.compare(body.password, user.passwordHash) : false;
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  setAuthCookie(res, String(user._id));
  res.json({ user: publicUser(user) });
});
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(userOf(req).oid).lean();
  if (!user) throw new HttpError(401, 'Account no longer exists', 'UNAUTHENTICATED');
  res.json({ user: publicUser(user) });
});
export default router;
