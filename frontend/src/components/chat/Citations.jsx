import { BookMarked, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
/** Which [n] markers the answer actually used. */
export function citedNumbers(text) {
  return new Set([...text.matchAll(/\[(\d{1,2})\]/g)].map((m) => Number(m[1])));
}
export function Citations({ citations, answer }) {
  const [open, setOpen] = useState(null);
  const used = citedNumbers(answer);
  // Only show sources the model actually cited; this also hides any made-up numbers.
  const shown = citations.filter((c) => used.has(c.n));
  if (!shown.length) return null;
  const active = shown.find((c) => c.n === open);
  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
        <BookMarked className="size-3.5" /> Sources
      </p>
      <div className="flex flex-wrap gap-2">
        {shown.map((c) => (
          <button
            key={c.n}
            onClick={() => setOpen(open === c.n ? null : c.n)}
            className={cn(
              'inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer',
              open === c.n
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
            )}
            aria-expanded={open === c.n}
          >
            <span className="font-semibold text-indigo-600">[{c.n}]</span>
            <span className="truncate">{c.documentTitle}</span>
            <span className="text-slate-400">· p. {c.page}</span>
            <ChevronDown className={cn('size-3 transition-transform', open === c.n && 'rotate-180')} />
          </button>
        ))}
      </div>
      {active && (
        <blockquote className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
          <span className="mb-1 block font-medium text-slate-800">
            {active.documentTitle}, page {active.page} (relevance {active.score})
          </span>
          {active.snippet}
        </blockquote>
      )}
    </div>
  );
}
