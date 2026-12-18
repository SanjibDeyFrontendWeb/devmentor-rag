const SEPARATORS = ['\n\n', '\n', '. ', ' '];
export function normalizePageText(raw) {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n') // trailing spaces
    .replace(/\n{3,}/g, '\n\n') // collapse big gaps
    .replace(/-\n(?=[a-z])/g, '') // re-join words hyphenated across lines
    .trim();
}
function splitRecursive(text, size, separators) {
  if (text.length <= size) return [text];
  const [sep, ...rest] = separators;
  if (sep === undefined) {
    // No separator left — hard cut.
    const out = [];
    for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
    return out;
  }
  const parts = text.split(sep);
  if (parts.length === 1) return splitRecursive(text, size, rest);
  // Greedily pack parts into pieces ≤ size; recurse into any part that is itself too big.
  const pieces = [];
  let current = '';
  for (const part of parts) {
    const candidate = current ? current + sep + part : part;
    if (candidate.length <= size) {
      current = candidate;
      continue;
    }
    if (current) pieces.push(current);
    if (part.length > size) {
      pieces.push(...splitRecursive(part, size, rest));
      current = '';
    } else {
      current = part;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}
/** Adds the tail of the previous piece to the start of each piece. */
function withOverlap(pieces, overlap) {
  if (overlap <= 0) return pieces;
  return pieces.map((piece, i) => {
    if (i === 0) return piece;
    const prev = pieces[i - 1];
    let tail = prev.slice(-overlap);
    const firstSpace = tail.indexOf(' ');
    if (firstSpace > 0 && firstSpace < overlap / 2) tail = tail.slice(firstSpace + 1); // start on a word
    return `${tail} ${piece}`;
  });
}
export function chunkPages(pages, size = 1200, overlap = 200) {
  const chunks = [];
  for (const { page, text } of pages) {
    const clean = normalizePageText(text);
    if (clean.length < 30) continue; // skip blank / image-only pages
    const pieces = withOverlap(splitRecursive(clean, size - overlap, SEPARATORS), overlap);
    for (const piece of pieces) {
      const t = piece.trim();
      if (t.length >= 30) chunks.push({ page, index: chunks.length, text: t });
    }
  }
  return chunks;
}
