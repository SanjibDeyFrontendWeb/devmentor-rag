import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { HttpError } from './errors.js';
export const AUTH_COOKIE = 'dm_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, config.JWT_SECRET, { expiresIn: '7d' });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true, // JS can't read it → XSS can't steal the session
    secure: config.isProd, // HTTPS only in production
    sameSite: 'lax', // not sent on cross-site POSTs → CSRF protection
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  });
}
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, secure: config.isProd, sameSite: 'lax', path: '/' });
}
/** Rejects the request unless it carries a valid JWT cookie. Sets req.user. */
export const requireAuth = (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next(new HttpError(401, 'Please log in', 'UNAUTHENTICATED'));
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    if (!payload.sub || !mongoose.isValidObjectId(payload.sub)) throw new Error('bad subject');
    req.user = { id: payload.sub, oid: new mongoose.Types.ObjectId(payload.sub) };
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired. Please log in again.', 'UNAUTHENTICATED'));
  }
};
/** Convenience for handlers that run after requireAuth. */
export function userOf(req) {
  if (!req.user) throw new HttpError(401, 'Please log in', 'UNAUTHENTICATED');
  return req.user;
}
