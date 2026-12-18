import { FileText } from 'lucide-react';
import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useDocuments } from '@/hooks/queries';
import { cn } from '@/lib/utils';
import { Select } from './ui';
/** Markdown renderer for AI answers. Raw HTML is not rendered (react-markdown default) → no XSS. */
export const Markdown = memo(function Markdown({ text, className }) {
  return (
    <div className={cn('prose-chat', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
});
export function CodeBlock({ code, className }) {
  return (
    <pre
      className={cn(
        'overflow-x-auto rounded-xl bg-ink p-4 text-left font-mono text-[13px] leading-6 text-slate-100 ring-1 ring-white/5',
        className,
      )}
    >
      <code>{code}</code>
    </pre>
  );
}
/** Dropdown of the user's READY documents. */
export function DocumentSelect({ value, onChange, allowAll, id, className }) {
  const { data: docs, isLoading } = useDocuments();
  const ready = (docs ?? []).filter((d) => d.status === 'ready');
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={isLoading} className={className}>
      {allowAll ? <option value="">All documents</option> : <option value="">Select a document…</option>}
      {ready.map((d) => (
        <option key={d._id} value={d._id}>
          {d.title}
        </option>
      ))}
    </Select>
  );
}
export function DocIcon({ className }) {
  return (
    <div
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600', className)}
    >
      <FileText className="size-5" />
    </div>
  );
}
