import { CheckCircle2, ChevronRight, Loader2, Wrench, XCircle } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
/** Human-friendly status while a tool is running (streaming tool-call status). */
const RUNNING_LABEL = {
  list_documents: 'Reading your library…',
  get_schedule: 'Checking your schedule…',
  create_study_task: 'Adding a task…',
  update_task: 'Updating a task…',
  delete_task: 'Removing a task…',
  generate_quiz: 'Writing a quiz from your notes…',
};
export const toolName = (p) => p.type.replace(/^tool-/, '');
function summary(name, input, output) {
  if (name === 'create_study_task' && input) return `${input.date ?? ''} · ${input.title ?? ''}`;
  if (name === 'update_task' && input) return `task ${String(input.taskId ?? '').slice(-6)}`;
  if (name === 'get_schedule' && output && typeof output === 'object' && 'count' in output)
    return `${output.count} tasks`;
  if (name === 'list_documents' && Array.isArray(output)) return `${output.length} documents`;
  return '';
}
/** Tool-call transparency: which tool ran, with what arguments, and what came back. */
export function ToolCallCard({ part }) {
  const [open, setOpen] = useState(false);
  const name = toolName(part);
  const running = part.state === 'input-streaming' || part.state === 'input-available';
  const failed = part.state === 'output-error';
  const input = part.input;
  return (
    <div
      className={cn(
        'rounded-lg border text-sm',
        failed
          ? 'border-red-200 bg-red-50'
          : running
            ? 'border-indigo-200 bg-indigo-50/50'
            : 'border-slate-200 bg-slate-50',
      )}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left cursor-pointer"
        aria-expanded={open}
      >
        {running ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-indigo-600" />
        ) : failed ? (
          <XCircle className="size-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
        )}
        <Wrench className="size-3.5 shrink-0 text-slate-400" />
        <code className="font-mono text-xs font-semibold text-slate-800">{name}</code>
        <span className="min-w-0 flex-1 truncate text-xs text-slate-500">
          {running ? (RUNNING_LABEL[name] ?? 'Running…') : failed ? part.errorText : summary(name, input, part.output)}
        </span>
        <ChevronRight className={cn('size-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-90')} />
      </button>
      {open && (
        <div className="space-y-2 border-t border-slate-200 px-3 py-2">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Arguments</p>
            <pre className="max-h-48 overflow-auto rounded bg-slate-900 p-2 font-mono text-[11px] text-slate-100">
              {JSON.stringify(part.input ?? {}, null, 2)}
            </pre>
          </div>
          {part.state === 'output-available' && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Result</p>
              <pre className="max-h-48 overflow-auto rounded bg-slate-900 p-2 font-mono text-[11px] text-slate-100">
                {JSON.stringify(part.output, null, 2)}
              </pre>
            </div>
          )}
          {failed && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-red-600">
                Error (sent back to the agent)
              </p>
              <p className="rounded bg-white p-2 text-xs text-red-800">{part.errorText}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
