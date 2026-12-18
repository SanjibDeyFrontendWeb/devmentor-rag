import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCw, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Page } from '@/components/layout/AppShell';
import { CodeBlock } from '@/components/shared';
import { Badge, Button, Card, ErrorState, Progress, Skeleton } from '@/components/ui';
import { qk } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
const LETTERS = ['A', 'B', 'C', 'D'];
export function QuizTakePage() {
  const { quizId = '' } = useParams();
  const queryClient = useQueryClient();
  const {
    data: quiz,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: qk.quiz(quizId),
    queryFn: () => api.get(`/quizzes/${quizId}`).then((r) => r.quiz),
  });
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const submit = useMutation({
    mutationFn: () =>
      api.post(`/quizzes/${quizId}/attempts`, { answers: quiz.questions.map((_, i) => answers[i] ?? -1) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.quizzes });
      void queryClient.invalidateQueries({ queryKey: qk.quizHistory });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (isLoading)
    return (
      <Page className="max-w-3xl">
        <Skeleton className="mb-6 h-8 w-1/2" />
        <Skeleton className="h-80" />
      </Page>
    );
  if (error || !quiz)
    return (
      <Page className="max-w-3xl">
        <ErrorState message={errorMessage(error) || 'Quiz not found'} onRetry={() => void refetch()} />
      </Page>
    );
  /* ---------------------------------------------------------- Results */
  if (submit.data) {
    const { attempt, results } = submit.data;
    const pct = Math.round((attempt.score / attempt.total) * 100);
    return (
      <Page className="max-w-3xl">
        <Link to="/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft className="size-4" /> All quizzes
        </Link>
        <Card className="mb-6 p-6 text-center">
          <p className="text-sm text-slate-500">{quiz.title}</p>
          <p
            className={cn(
              'mt-2 text-5xl font-bold',
              pct >= 70 ? 'text-emerald-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600',
            )}
          >
            {attempt.score}/{attempt.total}
          </p>
          <p className="mt-1 text-slate-600">
            {pct >= 70
              ? 'Great work!'
              : pct >= 40
                ? 'Getting there — review the explanations below.'
                : 'Worth another pass through the material.'}
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => {
              submit.reset();
              setAnswers([]);
              setCurrent(0);
            }}
          >
            <RotateCw /> Retake
          </Button>
        </Card>
        <div className="space-y-4">
          {results.map((r, i) => (
            <Card key={i} className={cn('p-5', r.correct ? 'border-emerald-200' : 'border-red-200')}>
              <div className="mb-2 flex items-start gap-2">
                {r.correct ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-red-600" />
                )}
                <p className="font-medium">
                  {i + 1}. {r.question}
                </p>
              </div>
              {r.codeSnippet && <CodeBlock code={r.codeSnippet} className="mb-3" />}
              <ul className="mb-3 space-y-1.5 text-sm">
                {r.options.map((o, j) => (
                  <li
                    key={j}
                    className={cn(
                      'rounded-md px-3 py-1.5',
                      j === r.correctIndex
                        ? 'bg-emerald-50 font-medium text-emerald-800'
                        : j === r.selectedIndex
                          ? 'bg-red-50 text-red-800 line-through'
                          : 'text-slate-600',
                    )}
                  >
                    {LETTERS[j]}. {o}
                  </li>
                ))}
              </ul>
              {r.selectedIndex === -1 && <p className="mb-2 text-xs text-amber-700">Not answered</p>}
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                <span className="font-semibold">Why: </span>
                {r.explanation}
              </p>
            </Card>
          ))}
        </div>
      </Page>
    );
  }
  /* ------------------------------------------------------------ Taking */
  const q = quiz.questions[current];
  const answeredCount = answers.filter((a) => a !== undefined && a >= 0).length;
  const isLast = current === quiz.questions.length - 1;
  return (
    <Page className="max-w-3xl">
      <Link to="/quizzes" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> All quizzes
      </Link>
      <h1 className="mb-1 text-2xl font-bold tracking-tight">{quiz.title}</h1>
      <div className="mb-6 flex items-center gap-3 text-sm text-slate-500">
        <Progress value={((current + 1) / quiz.questions.length) * 100} />
        <span className="shrink-0">
          {current + 1} / {quiz.questions.length}
        </span>
      </div>

      <Card className="p-6">
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Badge>{q.type === 'code' ? 'Explain this code' : 'Concept check'}</Badge>
          <Badge variant="secondary">{q.topic}</Badge>
          <Badge variant="secondary">{q.difficulty}</Badge>
        </div>
        <p className="mb-4 text-lg font-medium leading-relaxed">{q.question}</p>
        {q.codeSnippet && <CodeBlock code={q.codeSnippet} className="mb-4" />}
        <div className="grid gap-2" role="radiogroup" aria-label="Answer options">
          {q.options.map((o, j) => {
            const selected = answers[current] === j;
            return (
              <button
                key={j}
                role="radio"
                aria-checked={selected}
                onClick={() => setAnswers((a) => Object.assign([...a], { [current]: j }))}
                className={cn(
                  'flex items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer',
                  selected
                    ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:bg-slate-50',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {LETTERS[j]}
                </span>
                <span className="pt-0.5">{o}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button variant="outline" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0}>
          <ArrowLeft /> Back
        </Button>
        {isLast ? (
          <Button
            onClick={() => {
              if (
                answeredCount < quiz.questions.length &&
                !confirm(`You answered ${answeredCount}/${quiz.questions.length}. Submit anyway?`)
              )
                return;
              submit.mutate();
            }}
            loading={submit.isPending}
          >
            Submit quiz
          </Button>
        ) : (
          <Button onClick={() => setCurrent((c) => c + 1)}>
            Next <ArrowRight />
          </Button>
        )}
      </div>
    </Page>
  );
}
