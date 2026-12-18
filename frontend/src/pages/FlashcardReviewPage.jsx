import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, PartyPopper, RotateCcw, RotateCw, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Page } from '@/components/layout/AppShell';
import { CodeBlock } from '@/components/shared';
import { Badge, Button, Card, EmptyState, ErrorState, Progress, Skeleton } from '@/components/ui';
import { qk } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
export function FlashcardReviewPage() {
  const { deckId = '' } = useParams();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: qk.deck(deckId),
    queryFn: () => api.get(`/flashcards/${deckId}`).then((r) => r.deck),
  });
  const [mode, setMode] = useState('due');
  const [queue, setQueue] = useState([]);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ known: 0, again: 0 });
  // Build the review queue: due cards first (Leitner), or every card.
  const initialQueue = useMemo(() => {
    if (!data) return [];
    const now = Date.now();
    const cards = mode === 'due' ? data.cards.filter((c) => new Date(c.dueAt).getTime() <= now) : [...data.cards];
    return cards.sort((a, b) => a.box - b.box);
  }, [data, mode]);
  useEffect(() => {
    setQueue(initialQueue);
    setFlipped(false);
  }, [initialQueue]);
  const review = useMutation({
    mutationFn: ({ card, result }) => api.patch(`/flashcards/${deckId}/cards/${card._id}`, { result }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: qk.decks }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const reset = useMutation({
    mutationFn: () => api.post(`/flashcards/${deckId}/reset`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.deck(deckId) });
      void queryClient.invalidateQueries({ queryKey: qk.decks });
      setStats({ known: 0, again: 0 });
    },
  });
  const card = queue[0];
  function answer(result) {
    if (!card) return;
    review.mutate({ card, result });
    setStats((s) => ({ ...s, [result]: s[result] + 1 }));
    setFlipped(false);
    // "Again" puts the card at the back of this session's queue.
    setQueue((q) => (result === 'again' ? [...q.slice(1), { ...card, box: 1 }] : q.slice(1)));
  }
  // Keyboard: space = flip, → = known, ← = again
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.tagName === 'INPUT') return;
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === 'ArrowRight') answer('known');
      else if (flipped && e.key === 'ArrowLeft') answer('again');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (isLoading)
    return (
      <Page className="max-w-2xl">
        <Skeleton className="mb-6 h-8 w-1/2" />
        <Skeleton className="h-72 w-full" />
      </Page>
    );
  if (error || !data)
    return (
      <Page className="max-w-2xl">
        <ErrorState message={errorMessage(error) || 'Deck not found'} onRetry={() => void refetch()} />
      </Page>
    );
  const total = initialQueue.length;
  const done = stats.known + stats.again;
  return (
    <Page className="max-w-2xl">
      <Link
        to="/flashcards"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> All decks
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{data.title}</h1>
          <p className="text-sm text-slate-500">{data.cards.length} cards</p>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-1 text-sm">
          {['due', 'all'].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-3 py-1.5 font-medium cursor-pointer',
                mode === m ? 'bg-white shadow-xs' : 'text-slate-500',
              )}
            >
              {m === 'due' ? 'Due now' : 'Review all'}
            </button>
          ))}
        </div>
      </div>

      {card ? (
        <>
          <div className="mb-3 flex items-center gap-3 text-xs text-slate-500">
            <Progress value={total ? (Math.min(done, total) / total) * 100 : 0} />
            <span className="shrink-0">{queue.length} left</span>
          </div>

          <button
            key={`${card._id}-${flipped}`}
            onClick={() => setFlipped((f) => !f)}
            className="block w-full animate-flip-in text-left cursor-pointer [perspective:1000px]"
            aria-label={flipped ? 'Show question' : 'Show answer'}
          >
            <Card className={cn('flex min-h-72 flex-col p-6 sm:p-8', flipped && 'border-indigo-200 bg-indigo-50/40')}>
              <div className="mb-4 flex items-center justify-between">
                <Badge variant="secondary">{card.tag}</Badge>
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {flipped ? 'Answer' : 'Question'} · box {card.box}/5
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-4">
                <p className={cn('text-lg font-medium leading-relaxed', flipped ? 'text-slate-800' : 'text-slate-900')}>
                  {flipped ? card.back : card.front}
                </p>
                {card.codeSnippet && <CodeBlock code={card.codeSnippet} />}
              </div>
              <p className="mt-4 text-center text-xs text-slate-400">
                {flipped ? (card.page ? `Source: page ${card.page}` : '') : 'Click or press Space to flip'}
              </p>
            </Card>
          </button>

          <div
            className={cn(
              'mt-4 grid grid-cols-2 gap-3 transition-opacity',
              !flipped && 'pointer-events-none opacity-40',
            )}
          >
            <Button variant="outline" size="lg" onClick={() => answer('again')} disabled={!flipped}>
              <X className="text-red-600" /> Again <kbd className="ml-1 hidden text-xs text-slate-400 sm:inline">←</kbd>
            </Button>
            <Button variant="success" size="lg" onClick={() => answer('known')} disabled={!flipped}>
              <Check /> I knew it <kbd className="ml-1 hidden text-xs text-emerald-200 sm:inline">→</kbd>
            </Button>
          </div>
        </>
      ) : (
        <EmptyState
          icon={<PartyPopper />}
          title={done ? 'Session complete!' : 'Nothing due right now'}
          description={
            done
              ? `You knew ${stats.known} and repeated ${stats.again}. Known cards come back in 1–16 days depending on their box.`
              : 'All cards are scheduled for later. Review all cards anyway, or come back tomorrow.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={() => setMode(mode === 'all' ? 'due' : 'all')}>
                <RotateCw /> {mode === 'all' ? 'Due cards only' : 'Review all cards'}
              </Button>
              <Button variant="ghost" onClick={() => reset.mutate()} loading={reset.isPending}>
                <RotateCcw /> Reset progress
              </Button>
            </div>
          }
        />
      )}
    </Page>
  );
}
