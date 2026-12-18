import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { GenerateDialog } from '@/components/GenerateDialog';
import { Page } from '@/components/layout/AppShell';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Progress, SkeletonList } from '@/components/ui';
import { qk, useDecks } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
export function FlashcardsPage() {
  const { data: decks, isLoading, error, refetch } = useDecks();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const generate = useMutation({
    mutationFn: (input) => api.post('/flashcards/generate', input),
    onSuccess: ({ deck }) => {
      toast.success(`Created ${deck.cards.length} flashcards`);
      void queryClient.invalidateQueries({ queryKey: qk.decks });
      setOpen(false);
      navigate(`/flashcards/${deck._id}`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/flashcards/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: qk.decks }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Page>
      <PageHeader
        title="Flashcards"
        description="AI-generated cards from your documents, reviewed with spaced repetition."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Sparkles /> Generate deck
          </Button>
        }
      />

      {isLoading ? (
        <SkeletonList rows={3} />
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : !decks?.length ? (
        <EmptyState
          icon={<Layers />}
          title="No flashcard decks yet"
          description="Pick a document (and optionally a topic) and DevMentor will write cards covering the key concepts and code."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus /> Create your first deck
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d) => (
            <Card key={d._id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/flashcards/${d._id}`} className="font-semibold text-slate-900 hover:text-indigo-700">
                  {d.title}
                </Link>
                <button
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                  aria-label={`Delete deck ${d.title}`}
                  onClick={() => confirm(`Delete "${d.title}"?`) && remove.mutate(d._id)}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {d.topic && <Badge variant="secondary">{d.topic}</Badge>}
                <Badge variant={d.due ? 'warning' : 'success'}>{d.due ? `${d.due} due` : 'All caught up'}</Badge>
              </div>
              <div className="mt-4 flex-1">
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span>Mastered</span>
                  <span>
                    {d.mastered}/{d.total}
                  </span>
                </div>
                <Progress value={d.total ? (d.mastered / d.total) * 100 : 0} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">{timeAgo(d.createdAt)}</span>
                <Link to={`/flashcards/${d._id}`}>
                  <Button size="sm" variant={d.due ? 'default' : 'outline'}>
                    {d.due ? 'Review now' : 'Open'}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <GenerateDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Generate flashcards"
        description="Cards are created only from the selected document."
        counts={[5, 10, 15, 20]}
        defaultCount={10}
        loading={generate.isPending}
        onSubmit={(input) => generate.mutate(input)}
      />
    </Page>
  );
}
