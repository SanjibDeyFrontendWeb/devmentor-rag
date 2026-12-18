import mongoose, { Schema } from 'mongoose';
const { model } = mongoose;
/* ----------------------------------------------------------------- User */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);
export const User = model('User', userSchema);
/* ------------------------------------------------------------- Document */
const documentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    filename: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    pageCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
    error: { type: String },
  },
  { timestamps: true },
);
documentSchema.index({ userId: 1, createdAt: -1 });
export const DocumentModel = model('Document', documentSchema);
/* ---------------------------------------------------------------- Chunk */
// Mongo is always the source of truth for chunk TEXT (used for citations and
// flashcard/quiz sampling). The embedding is stored here only when
// VECTOR_STORE=mongo; with Pinecone the vector lives in Pinecone.
const chunkSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  documentId: { type: Schema.Types.ObjectId, required: true },
  page: { type: Number, required: true },
  index: { type: Number, required: true },
  text: { type: String, required: true },
  embedding: { type: [Number], default: undefined, select: false },
});
chunkSchema.index({ userId: 1, documentId: 1 });
export const Chunk = model('Chunk', chunkSchema);
/* --------------------------------------------------------- Conversation */
const conversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    kind: { type: String, enum: ['chat', 'agent'], default: 'chat' },
    title: { type: String, default: 'New conversation' },
    documentId: { type: Schema.Types.ObjectId, default: null },
    // Stored exactly as AI SDK UIMessage[] so they reload straight into useChat
    messages: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);
conversationSchema.index({ userId: 1, kind: 1, updatedAt: -1 });
export const Conversation = model('Conversation', conversationSchema);
/* -------------------------------------------------------- Flashcards */
const cardSchema = new Schema({
  front: { type: String, required: true },
  back: { type: String, required: true },
  codeSnippet: { type: String, default: null },
  tag: { type: String, default: 'general' },
  page: { type: Number, default: null },
  // Leitner spaced repetition: box 1 = see again now, box 5 = mastered
  box: { type: Number, default: 1, min: 1, max: 5 },
  dueAt: { type: Date, default: () => new Date() },
  lastReviewedAt: { type: Date, default: null },
});
const deckSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    documentId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    topic: { type: String, default: null },
    cards: { type: [cardSchema], default: [] },
  },
  { timestamps: true },
);
deckSchema.index({ userId: 1, createdAt: -1 });
export const FlashcardDeck = model('FlashcardDeck', deckSchema);
/* ------------------------------------------------------------- Quizzes */
const questionSchema = new Schema(
  {
    type: { type: String, enum: ['concept', 'code'], required: true },
    question: { type: String, required: true },
    codeSnippet: { type: String, default: null },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
    explanation: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  },
  { _id: false },
);
const quizSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    documentId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    topic: { type: String, default: null },
    questions: { type: [questionSchema], required: true },
  },
  { timestamps: true },
);
quizSchema.index({ userId: 1, createdAt: -1 });
export const Quiz = model('Quiz', quizSchema);
const attemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
    answers: { type: [Number], required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    perTopic: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);
attemptSchema.index({ userId: 1, createdAt: -1 });
export const QuizAttempt = model('QuizAttempt', attemptSchema);
/* ----------------------------------------------------------- StudyTask */
const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 2000 },
    topic: { type: String, default: 'general' },
    type: { type: String, enum: ['read', 'practice', 'quiz', 'build', 'review'], default: 'read' },
    date: { type: String, required: true }, // YYYY-MM-DD (a calendar day, no timezone games)
    durationMinutes: { type: Number, default: 60 },
    status: { type: String, enum: ['todo', 'done'], default: 'todo' },
    documentId: { type: Schema.Types.ObjectId, default: null },
    quizId: { type: Schema.Types.ObjectId, default: null },
    createdBy: { type: String, enum: ['agent', 'user'], default: 'user' },
  },
  { timestamps: true },
);
taskSchema.index({ userId: 1, date: 1 });
export const StudyTask = model('StudyTask', taskSchema);
