import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  CalendarCheck,
  Check,
  Clock,
  Flame,
  Layers,
  MessageSquare,
  Mic,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Page } from '@/components/layout/AppShell';
import { Aurora, Reveal, spotlight } from '@/components/motion';
import { Button, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { qk, useDecks, useDocuments, useQuizHistory, useTasks } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn, formatDay, todayISO } from '@/lib/utils';

const TYPE_STYLE = {
  read: 'bg-sky-50 text-sky-700 ring-sky-200',
  practice: 'bg-violet-50 text-violet-700 ring-violet-200',
  quiz: 'bg-amber-50 text-amber-800 ring-amber-200',
  build: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  review: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const QUICK = [
  {
    to: '/chat',
    icon: MessageSquare,
    title: 'Ask a question',
    text: 'Cited answers',
    tint: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
  },
  {
    to: '/library',
    icon: Upload,
    title: 'Upload a PDF',
    text: 'Grow your library',
    tint: 'bg-sky-50 text-sky-700 ring-sky-100',
  },
  {
    to: '/flashcards',
    icon: Layers,
    title: 'Review cards',
    text: 'Spaced repetition',
    tint: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  },
  {
    to: '/quizzes',
    icon: BrainCircuit,
    title: 'Take a quiz',
    text: 'Test yourself',
    tint: 'bg-amber-50 text-amber-800 ring-amber-100',
  },
  {
    to: '/voice',
    icon: Mic,
    title: 'Voice mode',
    text: 'Ask out loud',
    tint: 'bg-rose-50 text-rose-700 ring-rose-100',
  },
  {
    to: '/plan',
    icon: CalendarCheck,
    title: 'Plan my week',
    text: 'Agent roadmap',
    tint: 'bg-slate-100 text-slate-800 ring-slate-200',
  },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* -------------------------------------------------------------- Stat */
function Stat({ icon: Icon, label, value, hint, to, loading, delay, accent }) {
  return (
    <Reveal delay={delay} y={14}>
      <Link
        to={to}
        onMouseMove={spotlight}
        className="spotlight group block h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300/80 hover:shadow-lift"
      >
        <div className="flex items-start justify-between">
          <span
            className={cn(
              'flex size-10 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-105',
              accent,
            )}
          >
            <Icon className="size-[18px]" />
          </span>
          <ArrowUpRight className="size-4 text-slate-300 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-600" />
        </div>
        <div className="mt-5">
          {loading ? (
            <Skeleton className="h-8 w-14" />
          ) : (
            <p className="text-[32px] font-semibold leading-none tracking-[-0.04em] text-slate-900 tabular-nums">
              {value}
            </p>
          )}
          <p className="mt-2 text-sm font-medium text-slate-700">{label}</p>
          <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
        </div>
      </Link>
    </Reveal>
  );
}

/* ------------------------------------------------------- Quick ask box */
function QuickAsk() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      // Same flow as the Chat page: create the conversation, then it sends the first question.
      const { conversation } = await api.post('/conversations', { kind: 'chat', documentId: null });
      queryClient.setQueryData(qk.conversation(conversation._id), conversation);
      void queryClient.invalidateQueries({ queryKey: qk.conversations('chat') });
      navigate(`/chat/${conversation._id}`, { state: { pending: text } });
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="relative mt-7 max-w-xl">
      <div className="glass-dark flex items-center gap-2 rounded-2xl p-1.5 pl-4 transition-shadow focus-within:shadow-[0_0_0_4px_rgb(240_160_110/0.3)]">
        <Sparkles className="size-4 shrink-0 text-amber-200" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask anything about your documents…"
          aria-label="Ask a question"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-slate-400"
        />
        <Button
          type="submit"
          variant="light"
          size="sm"
          className="h-10 rounded-xl px-4"
          loading={busy}
          disabled={!q.trim()}
        >
          {!busy && <ArrowRight />}
          <span className="hidden sm:inline">Ask</span>
        </Button>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------- Score ring */
function ScoreRing({ score, total }) {
  const pct = total ? score / total : 0;
  const c = 2 * Math.PI * 15.5;
  return (
    <div className="relative size-16">
      <svg viewBox="0 0 36 36" className="size-16 -rotate-90">
        <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-slate-100" strokeWidth="3.5" />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          stroke="url(#ring)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="ring">
            <stop offset="0" stopColor="#e2683a" />
            <stop offset="1" stopColor="#f0a070" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums">
        {Math.round(pct * 100)}%
      </span>
    </div>
  );
}

/* --------------------------------------------------------------- Page */
export function DashboardPage() {
  const { user } = useAuth();
  const docs = useDocuments();
  const decks = useDecks();
  const tasks = useTasks();
  const history = useQuizHistory();
  const today = todayISO();

  const allTasks = tasks.data ?? [];
  const openTasks = allTasks.filter((t) => t.status === 'todo');
  const upcoming = openTasks.filter((t) => t.date >= today).slice(0, 5);
  const doneCount = allTasks.filter((t) => t.status === 'done').length;
  const due = (decks.data ?? []).reduce((n, d) => n + d.due, 0);
  const lastAttempt = history.data?.attempts[0];
  const firstName = user?.name.split(' ')[0];
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const setup = [
    { done: (docs.data?.length ?? 0) > 0, label: 'Upload your PDF files here', to: '/library' },
    { done: (decks.data?.length ?? 0) > 0, label: 'Generate a flashcard deck', to: '/flashcards' },
    { done: (history.data?.attempts.length ?? 0) > 0, label: 'Take a quiz', to: '/quizzes' },
    { done: allTasks.length > 0, label: 'Ask the agent for a study plan', to: '/plan' },
  ];
  const setupDone = setup.filter((s) => s.done).length;
  const loaded = !docs.isLoading && !decks.isLoading && !history.isLoading && !tasks.isLoading;

  return (
    <Page>
      {/* Greeting */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">{dateLabel}</p>
          <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-[-0.035em] text-slate-900 sm:text-[34px]">
            {greeting()}, <span className="font-display-accent text-accent pr-1 text-[1.12em]">{firstName}.</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <Link to="/library">
            <Button variant="outline">
              <Upload /> Upload PDF
            </Button>
          </Link>
          <Link to="/plan">
            <Button variant="dark">
              <CalendarCheck /> Plan my week
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero */}
      <Reveal y={16}>
        <section className="noise relative isolate overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-9">
          <Aurora className="opacity-90" />
          <div aria-hidden className="bg-grid absolute inset-0" />
          <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-300 ring-1 ring-white/10">
                <span className="size-1.5 rounded-full bg-amber-200" /> Your learning hub
              </p>
              <h2 className="mt-4 max-w-lg text-2xl font-semibold leading-snug tracking-[-0.03em] sm:text-[28px]">
                {upcoming[0] ? (
                  <>
                    Next up: <span className="text-accent-light">{upcoming[0].title}</span>
                  </>
                ) : docs.data?.length ? (
                  'What do you want to understand today?'
                ) : (
                  'Upload a PDF and turn it into your personal tutor.'
                )}
              </h2>
              <QuickAsk />
            </div>
            <div className="hidden grid-cols-2 gap-3 lg:grid">
              {[
                [Flame, 'Tasks done', doneCount, 'text-orange-300'],
                [Clock, 'Planned minutes', openTasks.reduce((n, t) => n + (t.durationMinutes || 0), 0), 'text-sky-300'],
                [
                  BookOpen,
                  'Ready docs',
                  (docs.data ?? []).filter((d) => d.status === 'ready').length,
                  'text-orange-300',
                ],
                [Layers, 'Decks', decks.data?.length ?? 0, 'text-amber-200'],
              ].map(([Icon, label, value, color]) => (
                <div key={label} className="glass-dark rounded-2xl p-4 transition-colors hover:bg-white/[0.08]">
                  <Icon className={cn('size-4', color)} />
                  <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
                  <p className="text-xs text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          icon={BookOpen}
          label="Documents"
          hint="In your library"
          value={docs.data?.length ?? 0}
          to="/library"
          loading={docs.isLoading}
          delay={0}
          accent="bg-indigo-50 text-indigo-600 ring-indigo-100"
        />
        <Stat
          icon={Layers}
          label="Cards due"
          hint={due ? 'Ready to review' : 'All caught up'}
          value={due}
          to="/flashcards"
          loading={decks.isLoading}
          delay={60}
          accent="bg-emerald-50 text-emerald-600 ring-emerald-100"
        />
        <Stat
          icon={CalendarCheck}
          label="Open tasks"
          hint="On your roadmap"
          value={openTasks.length}
          to="/plan"
          loading={tasks.isLoading}
          delay={120}
          accent="bg-sky-50 text-sky-600 ring-sky-100"
        />
        <Stat
          icon={Target}
          label="Last quiz"
          hint={lastAttempt ? 'Score' : 'No attempts yet'}
          value={lastAttempt ? `${lastAttempt.score}/${lastAttempt.total}` : '—'}
          to="/quizzes"
          loading={history.isLoading}
          delay={180}
          accent="bg-amber-50 text-amber-600 ring-amber-100"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Up next */}
        <Reveal className="lg:col-span-2" y={16}>
          <section className="h-full rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-semibold tracking-[-0.01em]">Up next</h2>
                <p className="text-xs text-slate-500">Your next study sessions</p>
              </div>
              <Link
                to="/plan"
                className="group flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
              >
                Roadmap <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </header>
            <div className="p-3 sm:p-4">
              {tasks.isLoading ? (
                <div className="space-y-2 p-2">
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                </div>
              ) : !upcoming.length ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-sky-100">
                    <CalendarCheck className="size-5" />
                  </span>
                  <p className="mt-4 font-medium text-slate-900">Nothing scheduled yet</p>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">
                    The study-plan agent can read your library and build a week of sessions for you.
                  </p>
                  <Link to="/plan" className="mt-5">
                    <Button size="sm" variant="outline">
                      <Sparkles /> Plan my week
                    </Button>
                  </Link>
                </div>
              ) : (
                <ul className="space-y-1">
                  {upcoming.map((t) => {
                    const [, m, d] = t.date.split('-');
                    const isToday = t.date === today;
                    return (
                      <li key={t._id}>
                        <Link
                          to="/plan"
                          className="group flex items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={cn(
                              'flex size-12 shrink-0 flex-col items-center justify-center rounded-xl ring-1',
                              isToday
                                ? 'bg-indigo-600 text-white ring-indigo-600'
                                : 'bg-white text-slate-700 ring-slate-200',
                            )}
                          >
                            <span className="text-[10px] font-medium uppercase leading-none opacity-70">
                              {new Date(2000, Number(m) - 1).toLocaleString(undefined, { month: 'short' })}
                            </span>
                            <span className="mt-0.5 text-base font-semibold leading-none">{Number(d)}</span>
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-slate-900">{t.title}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              <Clock className="size-3" /> {isToday ? 'Today' : formatDay(t.date)} · {t.durationMinutes}{' '}
                              min
                            </p>
                          </div>
                          <span
                            className={cn(
                              'hidden rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset sm:inline',
                              TYPE_STYLE[t.type] ?? 'bg-slate-100 text-slate-600 ring-slate-200',
                            )}
                          >
                            {t.type}
                          </span>
                          <ArrowRight className="size-4 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </Reveal>

        {/* Progress */}
        <Reveal delay={80} y={16}>
          <section className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <header className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="font-semibold tracking-[-0.01em]">Quiz performance</h2>
              <p className="text-xs text-slate-500">From your latest attempt</p>
            </header>
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              {history.isLoading ? (
                <Skeleton className="h-24" />
              ) : lastAttempt ? (
                <>
                  <div className="flex items-center gap-4">
                    <ScoreRing score={lastAttempt.score} total={lastAttempt.total} />
                    <div>
                      <p className="text-2xl font-semibold tracking-tight tabular-nums">
                        {lastAttempt.score}
                        <span className="text-base text-slate-400">/{lastAttempt.total}</span>
                      </p>
                      <p className="text-xs text-slate-500">correct answers</p>
                    </div>
                  </div>
                  <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-[0.12em] text-slate-400">
                    Topics to review
                  </p>
                  {history.data?.weakTopics.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {history.data.weakTopics.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="flex items-center gap-1.5 text-sm text-emerald-700">
                      <Check className="size-4" /> No weak topics. Nice work.
                    </p>
                  )}
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                    <Target className="size-5" />
                  </span>
                  <p className="mt-4 font-medium text-slate-900">No quiz yet</p>
                  <p className="mt-1 text-sm text-slate-500">Quizzes reveal the topics you should review.</p>
                  <Link to="/quizzes" className="mt-5">
                    <Button size="sm" variant="outline">
                      Take a quiz
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </section>
        </Reveal>
      </div>

      {/* Setup checklist, until everything has been tried once */}
      {loaded && setupDone < setup.length && (
        <Reveal className="mt-5" y={16}>
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold tracking-[-0.01em]">Get the most out of DevMentor</h2>
                <p className="text-xs text-slate-500">
                  {setupDone} of {setup.length} steps done
                </p>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 sm:w-48">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-1000"
                  style={{ width: `${(setupDone / setup.length) * 100}%` }}
                />
              </div>
            </div>
            <ol className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {setup.map((s, i) => (
                <li key={s.label}>
                  <Link
                    to={s.to}
                    className={cn(
                      'group flex h-full items-center gap-3 rounded-xl border p-3 text-sm transition-all',
                      s.done
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                        : 'border-slate-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-soft',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                        s.done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-600 group-hover:text-white',
                      )}
                    >
                      {s.done ? <Check className="size-3.5" /> : i + 1}
                    </span>
                    <span className="font-medium">
                      {s.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
      )}

      {/* Quick actions */}
      <div className="mt-8">
        <h2 className="mb-3 text-sm font-medium text-slate-500">Jump back in</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK.map(({ to, icon: Icon, title, text, tint }, i) => (
            <Reveal key={to} delay={i * 50} y={12}>
              <Link
                to={to}
                className="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <span
                  className={cn(
                    'flex size-9 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6',
                    tint,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <p className="mt-4 text-sm font-semibold text-slate-900">{title}</p>
                <p className="text-xs text-slate-500">{text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </Page>
  );
}
