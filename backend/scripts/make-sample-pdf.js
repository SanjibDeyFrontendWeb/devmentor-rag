/**
 * Generates a small multi-page text PDF for local testing (no dependencies).
 * Usage: node scripts/make-sample-pdf.js out.pdf
 */
import { writeFileSync } from 'node:fs';
const pages = [
  [
    'Go Concurrency Basics',
    'A goroutine is a lightweight thread managed by the Go runtime.',
    'Start one with the go keyword: go worker(i).',
    'Goroutines are cheap; a program can run thousands of them.',
  ],
  [
    'Channels',
    'Channels connect goroutines. Create one with make(chan int).',
    'An unbuffered channel blocks the sender until a receiver is ready.',
    'A buffered channel, make(chan int, 3), blocks only when the buffer is full.',
  ],
  [
    'sync.WaitGroup',
    'Use sync.WaitGroup to wait for a collection of goroutines to finish.',
    'Call wg.Add(1) before starting each goroutine and wg.Done() when it ends.',
    'wg.Wait() blocks until the counter reaches zero.',
  ],
];
const esc = (s) => s.replace(/[\\()]/g, (c) => `\\${c}`);
const objects = [];
const add = (body) => objects.push(body);
add('<< /Type /Catalog /Pages 2 0 R >>');
const kids = pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ');
add(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
pages.forEach((lines, i) => {
  const contentId = 5 + i * 2;
  add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
  );
  const text = lines.map((l, j) => `BT /F1 ${j === 0 ? 18 : 12} Tf 72 ${720 - j * 24} Td (${esc(l)}) Tj ET`).join('\n');
  add(`<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`);
});
let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((body, i) => {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync(process.argv[2] ?? 'sample.pdf', pdf);
console.log(`Wrote ${process.argv[2] ?? 'sample.pdf'} (${pages.length} pages)`);
