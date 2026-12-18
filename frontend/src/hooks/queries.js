import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
/** Query keys in one place so invalidation is consistent. */
export const qk = {
  health: ['health'],
  documents: ['documents'],
  conversations: (kind) => ['conversations', kind],
  conversation: (id) => ['conversation', id],
  decks: ['decks'],
  deck: (id) => ['deck', id],
  quizzes: ['quizzes'],
  quiz: (id) => ['quiz', id],
  quizHistory: ['quiz-history'],
  tasks: ['tasks'],
};
export function useHealth() {
  return useQuery({ queryKey: qk.health, queryFn: () => api.get('/health'), staleTime: 60_000 });
}
export function useDocuments() {
  return useQuery({
    queryKey: qk.documents,
    queryFn: () => api.get('/documents').then((r) => r.documents),
    // Poll every 2s while anything is still being ingested.
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === 'processing') ? 2000 : false),
  });
}
export function useConversations(kind) {
  return useQuery({
    queryKey: qk.conversations(kind),
    queryFn: () => api.get(`/conversations?kind=${kind}`).then((r) => r.conversations),
  });
}
export function useDecks() {
  return useQuery({ queryKey: qk.decks, queryFn: () => api.get('/flashcards').then((r) => r.decks) });
}
export function useQuizzes() {
  return useQuery({ queryKey: qk.quizzes, queryFn: () => api.get('/quizzes').then((r) => r.quizzes) });
}
export function useQuizHistory() {
  return useQuery({ queryKey: qk.quizHistory, queryFn: () => api.get('/quizzes/attempts/history') });
}
export function useTasks() {
  return useQuery({ queryKey: qk.tasks, queryFn: () => api.get('/tasks').then((r) => r.tasks) });
}
