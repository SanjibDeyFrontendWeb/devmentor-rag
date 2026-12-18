/**
 * Leitner-box spaced repetition (stretch goal).
 *  - "known"  → move up one box (max 5); next review in 1, 2, 4, 8, 16 days.
 *  - "again"  → back to box 1; due again immediately (stays in today's queue).
 */
const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16];
export function nextReview(box, result, now = new Date()) {
  const newBox = result === 'known' ? Math.min(5, box + 1) : 1;
  const days = result === 'known' ? INTERVAL_DAYS[newBox] : 0;
  const dueAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return { box: newBox, dueAt };
}
