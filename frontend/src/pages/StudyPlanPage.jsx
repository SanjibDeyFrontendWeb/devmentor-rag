import { useChat } from '@ai-sdk/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DefaultChatTransport } from 'ai';
import { Bot, CalendarDays, RotateCcw, Send, Sparkles, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { TaskBoard } from '@/components/agent/TaskBoard';
import { ToolCallCard, toolName } from '@/components/agent/ToolCallCard';
import { Markdown } from '@/components/shared';
import { Button, ErrorState, Input, Skeleton } from '@/components/ui';
import { qk, useConversations } from '@/hooks/queries';
import { api, chatErrorMessage, errorMessage } from '@/lib/api';
import { cn, todayISO } from '@/lib/utils';
const EXAMPLES = [
  'I have 7 days to learn the basics in my docs, 1 hour a day. Plan it.',
  "What's on my schedule this week?",
  'Move all of tomorrow’s tasks to the day after.',
  'Add a quiz on the hardest topic on day 3.',
];
const MUTATING_TOOLS = new Set(['create_study_task', 'update_task', 'delete_task', 'generate_quiz']);
export function StudyPlanPage() {
  const { data: sessions, isLoading } = useConversations('agent');
  const [sessionId, setSessionId] = useState(undefined);
  const [tab, setTab] = useState('agent');
  const [highlight, setHighlight] = useState(new Set());
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const queryClient = useQueryClient();
  // Resume the most recent agent session by default.
  useEffect(() => {
    if (sessionId === undefined && sessions) setSessionId(sessions[0]?._id ?? null);
  }, [sessions, sessionId]);
  const { data: conversation, isLoading: loadingConv } = useQuery({
    queryKey: qk.conversation(sessionId ?? ''),
    queryFn: () => api.get(`/conversations/${sessionId}`).then((r) => r.conversation),
    enabled: Boolean(sessionId),
    staleTime: Infinity,
  });
  const newSession = useMutation({
    mutationFn: () => api.post('/conversations', { kind: 'agent' }),
    onSuccess: ({ conversation: c }) => {
      queryClient.setQueryData(qk.conversation(c._id), c);
      void queryClient.invalidateQueries({ queryKey: qk.conversations('agent') });
      setSessionId(c._id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="flex h-[calc(100dvh-57px)] flex-col lg:h-dvh">
      {/* Mobile tabs */}
      <div className="flex border-b border-slate-200 bg-white lg:hidden">
        {['agent', 'board'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 py-2.5 text-sm font-medium cursor-pointer',
              tab === t ? 'border-b-2 border-indigo-600 text-indigo-700' : 'text-slate-500',
            )}
          >
            {t === 'agent' ? <Bot className="size-4" /> : <CalendarDays className="size-4" />}
            {t === 'agent' ? 'Agent' : 'Roadmap'}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <section
          className={cn(
            'flex min-w-0 flex-1 flex-col border-r border-slate-200 bg-white lg:flex',
            tab === 'agent' ? 'flex' : 'hidden',
          )}
        >
          {isLoading || (sessionId && loadingConv) ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-24" />
            </div>
          ) : (
            <AgentChat
              key={sessionId ?? 'none'}
              conversation={conversation ?? null}
              onNewSession={(prompt) => {
                setPendingPrompt(prompt ?? null);
                newSession.mutate();
              }}
              initialPrompt={pendingPrompt}
              onInitialPromptSent={() => setPendingPrompt(null)}
              creating={newSession.isPending}
              onTaskTouched={(ids) => setHighlight(new Set(ids))}
            />
          )}
        </section>
        <section
          className={cn('min-w-0 flex-1 bg-slate-50 lg:block lg:max-w-xl', tab === 'board' ? 'block' : 'hidden')}
        >
          <TaskBoard highlight={highlight} />
        </section>
      </div>
    </div>
  );
}
function AgentChat({ conversation, onNewSession, initialPrompt, onInitialPromptSent, creating, onTaskTouched }) {
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const seen = useRef(new Set());
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/agent',
        prepareSendMessagesRequest: ({ id, messages, body }) => ({
          body: { ...body, id, message: messages[messages.length - 1], today: todayISO() },
        }),
      }),
    [],
  );
  const { messages, sendMessage, status, error, stop, regenerate } = useChat({
    id: conversation?._id,
    messages: conversation?.messages ?? [],
    transport,
  });
  const busy = status === 'submitted' || status === 'streaming';
  // Chat ↔ dashboard sync: whenever a mutating tool finishes, refetch tasks.
  useEffect(() => {
    // Tool calls already in the saved history don't count.
    if (!seen.current.size) {
      for (const m of conversation?.messages ?? [])
        for (const p of m.parts) if ('toolCallId' in p) seen.current.add(String(p.toolCallId));
    }
    const touched = [];
    let changed = false;
    for (const m of messages) {
      for (const p of m.parts) {
        if (!p.type.startsWith('tool-') || p.state !== 'output-available' || seen.current.has(p.toolCallId)) continue;
        seen.current.add(p.toolCallId);
        const name = toolName(p);
        if (!MUTATING_TOOLS.has(name)) continue;
        changed = true;
        const out = p.output;
        const id = out?.created?.id ?? out?.updated?.id;
        if (id) touched.push(id);
        if (name === 'generate_quiz') void queryClient.invalidateQueries({ queryKey: qk.quizzes });
      }
    }
    if (changed) {
      void queryClient.invalidateQueries({ queryKey: qk.tasks });
      if (touched.length) onTaskTouched(touched);
    }
  }, [messages, conversation, queryClient, onTaskTouched]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status]);
  // First message of a brand-new session is sent once the session exists.
  // Sent from a zero-delay timer that the effect cleanup cancels: StrictMode's
  // test unmount makes useChat call chat.stop(), which would abort a message
  // sent on the first mount. The ref stops it from being sent twice.
  const sentInitial = useRef(false);
  useEffect(() => {
    if (!conversation || !initialPrompt || sentInitial.current) return;
    const timer = window.setTimeout(() => {
      sentInitial.current = true;
      onInitialPromptSent();
      void sendMessage({ text: initialPrompt });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [conversation, initialPrompt, onInitialPromptSent, sendMessage]);
  function submit(text) {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    if (!conversation) {
      onNewSession(q); // parent creates the session, remounts us, and we send q
      return;
    }
    void sendMessage({ text: q });
  }
  const onSubmit = (e) => {
    e.preventDefault();
    void submit(input);
  };
  return (
    <>
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <Sparkles className="size-4 text-indigo-600" />
        <h1 className="mr-auto font-semibold">Study-plan agent</h1>
        <Button size="sm" variant="ghost" onClick={() => onNewSession()} loading={creating} disabled={busy}>
          <RotateCcw /> New session
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
          {!messages.length ? (
            <div className="pt-6 text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Bot className="size-6" />
              </div>
              <h2 className="text-lg font-semibold">Plan your learning roadmap</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                The agent reads your library and schedule, then creates dated tasks — read, practice, build, quiz,
                review. You'll see every tool it calls.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => void submit(ex)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => <AgentMessage key={m.id} message={m} />)
          )}
          {status === 'submitted' && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Bot className="size-4 animate-pulse text-indigo-600" /> Thinking…
            </p>
          )}
          {error && (
            <ErrorState message={chatErrorMessage(error, 'The agent failed.')} onRetry={() => void regenerate()} />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <form onSubmit={onSubmit} className="border-t border-slate-200 p-3">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='e.g. "I have 10 days before my interview, plan my revision"'
            aria-label="Message the agent"
            maxLength={4000}
          />
          {busy ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void stop()}
              aria-label="Stop"
              className="size-10"
            >
              <Square />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || creating}
              aria-label="Send"
              className="size-10"
            >
              <Send />
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
function AgentMessage({ message }) {
  if (message.role === 'user') {
    const text = message.parts.map((p) => (p.type === 'text' ? p.text : '')).join('');
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-[15px] text-white">
          {text}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Bot className="size-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {message.parts.map((p, i) => {
          if (p.type === 'text') return p.text.trim() ? <Markdown key={i} text={p.text} /> : null;
          if (p.type.startsWith('tool-')) return <ToolCallCard key={i} part={p} />;
          return null; // step boundaries, reasoning, etc.
        })}
      </div>
    </div>
  );
}
