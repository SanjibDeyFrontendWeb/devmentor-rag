import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, CalendarDays, CheckCircle2, Circle, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Select,
  SkeletonList,
  Textarea,
} from '@/components/ui';
import { qk, useTasks } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn, formatDay, todayISO } from '@/lib/utils';
const TYPE_STYLE = {
  read: 'bg-sky-50 text-sky-700 ring-sky-200',
  practice: 'bg-violet-50 text-violet-700 ring-violet-200',
  build: 'bg-orange-50 text-orange-700 ring-orange-200',
  quiz: 'bg-pink-50 text-pink-700 ring-pink-200',
  review: 'bg-teal-50 text-teal-700 ring-teal-200',
};
const emptyDraft = () => ({
  title: '',
  description: '',
  topic: '',
  type: 'read',
  date: todayISO(),
  durationMinutes: 60,
});
/** The "normal dashboard view" of tasks. Same collection the agent writes to. */
export function TaskBoard({ highlight }) {
  const { data: tasks, isLoading, error, refetch } = useTasks();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [showDone, setShowDone] = useState(true);
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: qk.tasks });
  const toggle = useMutation({
    mutationFn: (t) => api.patch(`/tasks/${t._id}`, { status: t.status === 'done' ? 'todo' : 'done' }),
    // Optimistic update: the checkbox flips instantly.
    onMutate: async (t) => {
      await queryClient.cancelQueries({ queryKey: qk.tasks });
      const prev = queryClient.getQueryData(qk.tasks);
      queryClient.setQueryData(qk.tasks, (old) =>
        old?.map((x) => (x._id === t._id ? { ...x, status: x.status === 'done' ? 'todo' : 'done' } : x)),
      );
      return { prev };
    },
    onError: (e, _t, ctx) => {
      queryClient.setQueryData(qk.tasks, ctx?.prev);
      toast.error(errorMessage(e));
    },
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/tasks/${id}`),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const save = useMutation({
    mutationFn: ({ id, draft }) => {
      const body = { ...draft, topic: draft.topic.trim() || 'general' };
      return id ? api.patch(`/tasks/${id}`, body) : api.post('/tasks', body);
    },
    onSuccess: () => {
      invalidate();
      setEditing(null);
      toast.success('Task saved');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const visible = (tasks ?? []).filter((t) => showDone || t.status === 'todo');
  const groups = visible.reduce((acc, t) => {
    (acc[t.date] ??= []).push(t);
    return acc;
  }, {});
  const total = tasks?.length ?? 0;
  const done = tasks?.filter((t) => t.status === 'done').length ?? 0;
  const today = todayISO();
  function onSave(e) {
    e.preventDefault();
    if (editing) save.mutate(editing);
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3">
        <CalendarDays className="size-4 text-slate-400" />
        <h2 className="mr-auto font-semibold">
          Roadmap{' '}
          <span className="text-sm font-normal text-slate-500">
            · {done}/{total} done
          </span>
        </h2>
        <label className="flex items-center gap-1.5 text-xs text-slate-500">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show done
        </label>
        <Button size="sm" variant="outline" onClick={() => setEditing({ id: null, draft: emptyDraft() })}>
          <Plus /> Add task
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <SkeletonList rows={4} />
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : !total ? (
          <EmptyState
            icon={<CalendarDays />}
            title="No study tasks yet"
            description='Ask the agent something like "I have 7 days to learn Go concurrency, 1 hour a day — plan it", or add a task yourself.'
          />
        ) : (
          <div className="space-y-5">
            {Object.entries(groups).map(([date, items]) => (
              <section key={date}>
                <h3
                  className={cn(
                    'mb-2 text-xs font-semibold uppercase tracking-wide',
                    date === today ? 'text-indigo-600' : date < today ? 'text-slate-400' : 'text-slate-500',
                  )}
                >
                  {date === today ? 'Today · ' : ''}
                  {formatDay(date)}
                </h3>
                <ul className="space-y-2">
                  {items.map((t) => (
                    <li
                      key={t._id}
                      className={cn(
                        'group rounded-lg border bg-white p-3 transition-colors',
                        highlight.has(t._id) ? 'border-indigo-300 ring-2 ring-indigo-200' : 'border-slate-200',
                        t.status === 'done' && 'opacity-60',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => toggle.mutate(t)}
                          className="mt-0.5 cursor-pointer"
                          aria-label={t.status === 'done' ? 'Mark as not done' : 'Mark as done'}
                        >
                          {t.status === 'done' ? (
                            <CheckCircle2 className="size-5 text-emerald-600" />
                          ) : (
                            <Circle className="size-5 text-slate-300 hover:text-indigo-500" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={cn('font-medium', t.status === 'done' && 'line-through')}>{t.title}</p>
                          {t.description && (
                            <p className="mt-0.5 line-clamp-3 text-sm text-slate-600">{t.description}</p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className={cn('rounded-full px-2 py-0.5 text-xs font-medium ring-1', TYPE_STYLE[t.type])}
                            >
                              {t.type}
                            </span>
                            <Badge variant="secondary">{t.topic}</Badge>
                            <span className="flex items-center gap-1 text-xs text-slate-400">
                              <Clock className="size-3" /> {t.durationMinutes} min
                            </span>
                            {t.createdBy === 'agent' && (
                              <span
                                className="flex items-center gap-1 text-xs text-slate-400"
                                title="Created by the agent"
                              >
                                <Bot className="size-3" /> agent
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                          <button
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            aria-label={`Edit ${t.title}`}
                            onClick={() =>
                              setEditing({
                                id: t._id,
                                draft: {
                                  title: t.title,
                                  description: t.description,
                                  topic: t.topic,
                                  type: t.type,
                                  date: t.date,
                                  durationMinutes: t.durationMinutes,
                                },
                              })
                            }
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                            aria-label={`Delete ${t.title}`}
                            onClick={() => remove.mutate(t._id)}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit task' : 'New task'}>
        {editing && (
          <form onSubmit={onSave} className="space-y-4">
            <Field label="Title" htmlFor="t-title">
              <Input
                id="t-title"
                required
                minLength={3}
                maxLength={160}
                value={editing.draft.title}
                onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, title: e.target.value } })}
              />
            </Field>
            <Field label="Description" htmlFor="t-desc">
              <Textarea
                id="t-desc"
                rows={3}
                maxLength={2000}
                value={editing.draft.description}
                onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, description: e.target.value } })}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date" htmlFor="t-date">
                <Input
                  id="t-date"
                  type="date"
                  required
                  value={editing.draft.date}
                  onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, date: e.target.value } })}
                />
              </Field>
              <Field label="Minutes" htmlFor="t-min">
                <Input
                  id="t-min"
                  type="number"
                  min={10}
                  max={480}
                  required
                  value={editing.draft.durationMinutes}
                  onChange={(e) =>
                    setEditing({ ...editing, draft: { ...editing.draft, durationMinutes: Number(e.target.value) } })
                  }
                />
              </Field>
              <Field label="Type" htmlFor="t-type">
                <Select
                  id="t-type"
                  value={editing.draft.type}
                  onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, type: e.target.value } })}
                >
                  {Object.keys(TYPE_STYLE).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Topic" htmlFor="t-topic">
                <Input
                  id="t-topic"
                  maxLength={60}
                  value={editing.draft.topic}
                  onChange={(e) => setEditing({ ...editing, draft: { ...editing.draft, topic: e.target.value } })}
                  placeholder="general"
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                Save
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
