import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BrainCircuit, History, Plus, Sparkles, Target, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { GenerateDialog } from '@/components/GenerateDialog';
import { Page } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  PageHeader,
  Progress,
  Skeleton,
  SkeletonList,
} from '@/components/ui';
import { qk, useQuizHistory, useQuizzes } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn, timeAgo } from '@/lib/utils';
export function QuizzesPage() {
  const { data: quizzes, isLoading, error, refetch } = useQuizzes();
  const history = useQuizHistory();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const generate = useMutation({
    mutationFn: (input) => api.post('/quizzes/generate', input),
    onSuccess: ({ quizId }) => {
      toast.success('Quiz ready!');
      void queryClient.invalidateQueries({ queryKey: qk.quizzes });
      setOpen(false);
      navigate(`/quizzes/${quizId}`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/quizzes/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.quizzes });
      void queryClient.invalidateQueries({ queryKey: qk.quizHistory });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Page>
      <PageHeader
        title="Quizzes"
        description='Concept checks and "explain this code" questions, scored with explanations.'
        actions={
          <Button onClick={() => setOpen(true)}>
            <Sparkles /> Generate quiz
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {isLoading ? (
            <SkeletonList rows={3} />
          ) : error ? (
            <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
          ) : !quizzes?.length ? (
            <EmptyState
              icon={<BrainCircuit />}
              title="No quizzes yet"
              description="Generate a quiz from any document. Code-heavy material gets 'what does this print?' questions."
              action={
                <Button onClick={() => setOpen(true)}>
                  <Plus /> Create a quiz
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3">
              {quizzes.map((q) => (
                <Card key={q._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <BrainCircuit className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{q.title}</p>
                    <p className="text-xs text-slate-500">
                      {q.questionCount} questions · {q.attempts} attempt{q.attempts === 1 ? '' : 's'} ·{' '}
                      {timeAgo(q.createdAt)}
                    </p>
                  </div>
                  {q.bestScore !== null && (
                    <Badge variant={q.bestScore / q.questionCount >= 0.7 ? 'success' : 'warning'}>
                      Best {q.bestScore}/{q.questionCount}
                    </Badge>
                  )}
                  <div className="flex gap-2">
                    <Link to={`/quizzes/${q._id}`}>
                      <Button size="sm">{q.attempts ? 'Retake' : 'Start'}</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete quiz ${q.title}`}
                      onClick={() => confirm(`Delete "${q.title}" and its history?`) && remove.mutate(q._id)}
                    >
                      <Trash2 className="text-red-600" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="size-4 text-indigo-600" /> Topic accuracy
              </CardTitle>
            </CardHeader>
            <CardContent>
              {history.isLoading ? (
                <Skeleton className="h-24" />
              ) : !history.data?.topics.length ? (
                <p className="text-sm text-slate-500">Take a quiz to see which topics need work.</p>
              ) : (
                <ul className="space-y-3">
                  {history.data.topics.slice(0, 8).map((t) => (
                    <li key={t.topic}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span
                          className={cn('font-medium', history.data.weakTopics.includes(t.topic) && 'text-red-700')}
                        >
                          {t.topic}
                          {history.data.weakTopics.includes(t.topic) && <span className="ml-1 text-xs">(weak)</span>}
                        </span>
                        <span className="text-slate-500">
                          {t.correct}/{t.total}
                        </span>
                      </div>
                      <Progress value={t.accuracy * 100} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-4 text-indigo-600" /> Recent attempts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {history.isLoading ? (
                <Skeleton className="h-24" />
              ) : !history.data?.attempts.length ? (
                <p className="text-sm text-slate-500">No attempts yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {history.data.attempts.slice(0, 8).map((a) => (
                    <li key={a._id} className="flex items-center justify-between py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate">{a.quizTitle}</p>
                        <p className="text-xs text-slate-400">{timeAgo(a.createdAt)}</p>
                      </div>
                      <span
                        className={cn(
                          'font-semibold',
                          a.score / a.total >= 0.7 ? 'text-emerald-600' : 'text-amber-600',
                        )}
                      >
                        {a.score}/{a.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <GenerateDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Generate a quiz"
        description="Questions, answers and explanations come only from the selected document."
        counts={[5, 6, 8, 10]}
        defaultCount={5}
        withDifficulty
        loading={generate.isPending}
        onSubmit={(input) => generate.mutate(input)}
      />
    </Page>
  );
}
