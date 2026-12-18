import { useChat } from '@ai-sdk/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DefaultChatTransport } from 'ai';
import {
  AlertTriangle,
  Bot,
  MessageSquare,
  RotateCcw,
  MessageSquarePlus,
  SearchX,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Citations } from '@/components/chat/Citations';
import { DocumentSelect, Markdown } from '@/components/shared';
import { Badge, Button, EmptyState, ErrorState, Skeleton, SkeletonList, Textarea } from '@/components/ui';
import { qk, useConversations, useDocuments } from '@/hooks/queries';
import { api, chatErrorMessage, errorMessage } from '@/lib/api';
import { cn, timeAgo } from '@/lib/utils';
const SUGGESTIONS = [
  'Summarise the key concepts in this material',
  'Explain the most important API with a code example',
  'What are common mistakes beginners make here?',
];
/* ----------------------------------------------------------------- Page */
export function ChatPage() {
  const { conversationId } = useParams();
  const {
    data: conversation,
    isLoading,
    error,
  } = useQuery({
    queryKey: qk.conversation(conversationId ?? ''),
    queryFn: () => api.get(`/conversations/${conversationId}`).then((r) => r.conversation),
    enabled: Boolean(conversationId),
    staleTime: Infinity, // useChat owns the live state after load
  });
  return (
    <div className="flex h-[calc(100dvh-57px)] lg:h-dvh">
      <ConversationSidebar activeId={conversationId} />
      <div className="flex min-w-0 flex-1 flex-col">
        {conversationId && isLoading ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="ml-auto h-16 w-2/3" />
            <Skeleton className="h-32 w-3/4" />
          </div>
        ) : conversationId && error ? (
          <div className="p-6">
            <ErrorState message={errorMessage(error)} />
            <Link to="/chat" className="mt-3 inline-block text-sm text-indigo-600 hover:underline">
              Start a new chat
            </Link>
          </div>
        ) : (
          <ChatWindow key={conversationId ?? 'new'} conversation={conversation ?? null} />
        )}
      </div>
    </div>
  );
}
/* ------------------------------------------------------------- Sidebar */
function ConversationSidebar({ activeId }) {
  const { data, isLoading } = useConversations('chat');
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/conversations/${id}`),
    onSuccess: (_d, id) => {
      void queryClient.invalidateQueries({ queryKey: qk.conversations('chat') });
      if (id === activeId) navigate('/chat');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="p-3">
        <Link to="/chat">
          <Button variant="outline" className="w-full justify-start">
            <MessageSquarePlus /> New chat
          </Button>
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <SkeletonList rows={4} className="px-1" />
        ) : !data?.length ? (
          <p className="px-3 py-6 text-center text-sm text-slate-400">No conversations yet</p>
        ) : (
          data.map((c) => (
            <div
              key={c._id}
              className={cn(
                'group flex items-center gap-1 rounded-lg pr-1 text-sm',
                c._id === activeId ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              <Link to={`/chat/${c._id}`} className="min-w-0 flex-1 px-3 py-2">
                <p className="truncate font-medium">{c.title}</p>
                <p className="text-xs text-slate-400">{timeAgo(c.updatedAt)}</p>
              </Link>
              <button
                onClick={() => remove.mutate(c._id)}
                className="rounded p-1.5 text-slate-400 opacity-0 hover:bg-slate-100 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                aria-label={`Delete conversation ${c.title}`}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
/* -------------------------------------------------------------- Window */
function ChatWindow({ conversation }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: docs } = useDocuments();
  const hasReadyDocs = docs?.some((d) => d.status === 'ready');
  const [documentId, setDocumentId] = useState(conversation?.documentId ?? params.get('doc') ?? '');
  const [input, setInput] = useState('');
  const [creating, setCreating] = useState(false);
  const bottomRef = useRef(null);
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        // Send only the new message; the server loads history from MongoDB.
        prepareSendMessagesRequest: ({ id, messages, body }) => ({
          body: { ...body, id, message: messages[messages.length - 1] },
        }),
      }),
    [],
  );
  const { messages, sendMessage, status, error, regenerate, stop } = useChat({
    id: conversation?._id,
    messages: conversation?.messages ?? [],
    transport,
    onFinish: () => {
      void queryClient.invalidateQueries({ queryKey: qk.conversations('chat') });
      // Refresh the header title (the server names the chat after the first question).
      // useChat keeps its own messages, so this refetch doesn't reset the thread.
      if (conversation) void queryClient.invalidateQueries({ queryKey: qk.conversation(conversation._id) });
    },
  });
  const busy = status === 'submitted' || status === 'streaming';
  // A brand-new chat navigates here with the first question in router state.
  const pending = location.state?.pending;
  // Sent from a zero-delay timer that the effect cleanup cancels: in StrictMode
  // React mounts, unmounts and remounts once, and useChat's unmount cleanup calls
  // chat.stop(), which would abort a message sent on the first mount.
  const sentPending = useRef(false);
  useEffect(() => {
    if (!conversation || !pending || sentPending.current) return;
    const timer = window.setTimeout(() => {
      sentPending.current = true;
      navigate(location.pathname, { replace: true, state: null });
      void sendMessage({ text: pending }, { body: { documentId: documentId || null } });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [conversation, pending, documentId, sendMessage, navigate, location.pathname]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status]);
  async function submit(text) {
    const q = text.trim();
    if (!q || busy || creating) return;
    setInput('');
    if (!conversation) {
      // First message: create the conversation, then the new window sends it.
      setCreating(true);
      try {
        const { conversation: created } = await api.post('/conversations', {
          kind: 'chat',
          documentId: documentId || null,
        });
        queryClient.setQueryData(qk.conversation(created._id), created);
        void queryClient.invalidateQueries({ queryKey: qk.conversations('chat') });
        navigate(`/chat/${created._id}`, { state: { pending: q } });
      } catch (e) {
        toast.error(errorMessage(e));
        setInput(q);
        setCreating(false);
      }
      return;
    }
    void sendMessage({ text: q }, { body: { documentId: documentId || null } });
  }
  const onSubmit = (e) => {
    e.preventDefault();
    void submit(input);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit(input);
    }
  };
  return (
    <>
      {/* Header: scope selector */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <MessageSquare className="size-4 text-slate-400" />
        <h1 className="mr-auto truncate font-semibold">{conversation?.title ?? 'New conversation'}</h1>
        <label htmlFor="scope" className="text-xs text-slate-500">
          Search in
        </label>
        <DocumentSelect
          id="scope"
          allowAll
          value={documentId}
          onChange={setDocumentId}
          className="h-9 w-56 max-w-full"
        />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
          {!messages.length && !creating ? (
            hasReadyDocs === false ? (
              <EmptyState
                icon={<Bot />}
                title="Upload a document first"
                description="DevMentor answers only from your material, so add a PDF to your library to start chatting."
                action={
                  <Link to="/library">
                    <Button>Go to library</Button>
                  </Link>
                }
              />
            ) : (
              <div className="pt-8 text-center">
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <Bot className="size-6" />
                </div>
                <h2 className="text-lg font-semibold">Ask anything about your material</h2>
                <p className="mt-1 text-sm text-slate-500">Every answer cites the document and page it came from.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => void submit(s)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : (
            messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                loading={busy && i === messages.length - 1}
                onRetry={
                  i === messages.length - 1 && !busy
                    ? () => void regenerate({ body: { documentId: documentId || null } })
                    : undefined
                }
              />
            ))
          )}

          {(status === 'submitted' || creating) && (
            <TypingIndicator label={creating ? 'Starting conversation…' : 'Searching your notes…'} />
          )}
          {error && (
            <ErrorState
              message={chatErrorMessage(error, 'The answer failed to generate.')}
              onRetry={() => void regenerate({ body: { documentId: documentId || null } })}
            />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={onSubmit} className="border-t border-slate-200 bg-white p-3 sm:p-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about your docs… (Shift+Enter for a new line)"
            rows={1}
            maxLength={4000}
            className="max-h-40 min-h-11 resize-none"
            aria-label="Message"
          />
          {busy ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void stop()}
              aria-label="Stop generating"
              className="size-11"
            >
              <Square />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || creating}
              aria-label="Send"
              className="size-11"
            >
              <Send />
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
function TypingIndicator({ label }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-500">
      <div className="flex size-8 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Bot className="size-4" />
      </div>
      <span className="flex gap-1">
        <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-slate-400" />
      </span>
      {label}
    </div>
  );
}
function MessageBubble({ message, loading, onRetry }) {
  const text = message.parts
    .filter((p) => p.type === 'text')
    .map((p) => p.text)
    .join('');
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-[15px] text-white">
          {text}
        </div>
      </div>
    );
  }
  const citations = message.parts.find((p) => p.type === 'data-citations')?.data ?? [];
  const notFound = text.trimStart().startsWith("I couldn't find this");
  return (
    <div className="flex gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Bot className="size-4" />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-xs">
        {notFound && (
          <Badge variant="warning" className="mb-2">
            <SearchX className="size-3" /> Not found in your material
          </Badge>
        )}
        {text ? (
          <Markdown text={text} />
        ) : loading ? (
          <Skeleton className="h-4 w-1/3" />
        ) : (
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <AlertTriangle className="size-4 shrink-0 text-amber-500" />
            <span className="min-w-0 flex-1">
              No answer came back. The free AI tier may be busy or rate limited: wait a minute, then retry.
            </span>
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry}>
                <RotateCcw /> Retry
              </Button>
            )}
          </div>
        )}
        <Citations citations={citations} answer={text} />
      </div>
    </div>
  );
}
