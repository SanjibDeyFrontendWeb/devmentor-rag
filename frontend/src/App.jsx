import { Route, Routes } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ChatPage } from './pages/ChatPage';
import { DashboardPage } from './pages/DashboardPage';
import { FlashcardReviewPage } from './pages/FlashcardReviewPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { QuizTakePage } from './pages/QuizTakePage';
import { QuizzesPage } from './pages/QuizzesPage';
import { StudyPlanPage } from './pages/StudyPlanPage';
import { VoicePage } from './pages/VoicePage';
export default function App() {
  return (
    <Routes>
      {/* Public homepage; signed-in users see a 'Go to dashboard' button instead of sign in. */}
      <Route index element={<HomePage />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="chat/:conversationId" element={<ChatPage />} />
          <Route path="flashcards" element={<FlashcardsPage />} />
          <Route path="flashcards/:deckId" element={<FlashcardReviewPage />} />
          <Route path="quizzes" element={<QuizzesPage />} />
          <Route path="quizzes/:quizId" element={<QuizTakePage />} />
          <Route path="voice" element={<VoicePage />} />
          <Route path="plan" element={<StudyPlanPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
