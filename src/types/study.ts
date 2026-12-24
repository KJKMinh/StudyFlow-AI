// ── Study Methods ──────────────────────────────────────────────────

export type StudyMethod =
  | 'flashcard'
  | 'pomodoro'
  | 'active_recall'
  | 'feynman'
  | 'spaced_repetition';

export interface StudyMethodMeta {
  id: StudyMethod;
  label: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
  icon: string; // lucide icon name
}

export const STUDY_METHODS: Record<StudyMethod, StudyMethodMeta> = {
  flashcard: {
    id: 'flashcard',
    label: 'Flashcard (Thẻ ghi nhớ 2 mặt)',
    shortLabel: 'Flashcard',
    description: 'Lật thẻ 3D ghi nhớ định nghĩa, khái niệm và tự đánh giá mức độ thuộc.',
    badgeColor: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
    icon: 'Layers',
  },
  pomodoro: {
    id: 'pomodoro',
    label: 'Pomodoro (Tập trung 25/5)',
    shortLabel: 'Pomodoro',
    description: 'Chia phiên học 25 phút tập trung sâu, 5 phút nghỉ ngắn chống kiệt sức.',
    badgeColor: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    icon: 'Timer',
  },
  active_recall: {
    id: 'active_recall',
    label: 'Active Recall (Gợi nhớ chủ động)',
    shortLabel: 'Active Recall',
    description: 'Tự trả lời câu hỏi trọng tâm trước khi xem đáp án để củng cố trí nhớ dài hạn.',
    badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    icon: 'Brain',
  },
  feynman: {
    id: 'feynman',
    label: 'Kỹ thuật Feynman',
    shortLabel: 'Feynman',
    description: 'Tự giảng giải khái niệm bằng ngôn ngữ đơn giản để phát hiện lỗ hổng kiến thức.',
    badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    icon: 'MessageSquareText',
  },
  spaced_repetition: {
    id: 'spaced_repetition',
    label: 'Spaced Repetition (Lặp lại ngắt quãng)',
    shortLabel: 'Spaced Rep',
    description: 'Tự động lên lịch ôn tập vào các mốc Ngày 1 – 3 – 7 – 14 chống quên lãng.',
    badgeColor: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/30',
    icon: 'Repeat',
  },
};

export const ALL_STUDY_METHODS: StudyMethod[] = [
  'flashcard',
  'pomodoro',
  'active_recall',
  'feynman',
  'spaced_repetition',
];

// ── Flashcard ─────────────────────────────────────────────────────

export type CardRating = 'again' | 'hard' | 'good' | 'easy';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  mastery: number;          // 0–100
  lastRating?: CardRating;
  nextReviewDate?: string;  // YYYY-MM-DD
  reviewCount: number;
}

// ── Active Recall ─────────────────────────────────────────────────

export type RecallStatus = 'unanswered' | 'remembered' | 'needs_review';

export interface RecallQuestion {
  id: string;
  question: string;
  expectedAnswer: string;
  keyPoints: string[];
  userAnswer?: string;
  status: RecallStatus;
}

// ── Feynman Exercise ──────────────────────────────────────────────

export interface FeynmanFeedback {
  score: number;              // 0–100
  summary: string;
  coveredKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  evaluatedBy: 'gemini' | 'offline';
  evaluatedAt: number;
}

export interface FeynmanExercise {
  concept: string;
  prompt: string;
  targetKeywords: string[];
  modelExplanation: string;
  userExplanation?: string;
  feedback?: FeynmanFeedback;
}

// ── Spaced Repetition ─────────────────────────────────────────────

export interface ReviewSession {
  id: string;
  lessonId: string;
  lessonTitle: string;
  planId: string;
  intervalDay: 1 | 3 | 7 | 14;
  scheduledDate: string;      // YYYY-MM-DD
  completed: boolean;
  completedAt?: number;
}

// ── Lesson ────────────────────────────────────────────────────────

export interface StudyLesson {
  id: string;
  order: number;
  week: number;
  dayOfWeek: number;          // 1..7 (Thứ 2 .. CN)
  scheduledDate: string;      // YYYY-MM-DD
  title: string;
  summary: string;
  keyTakeaways: string[];
  keywords: string[];
  contentMarkdown: string;
  audioScriptMarkdown?: string;
  estimatedMinutes: number;
  completed: boolean;
  completedAt?: number;
  pomodoroCount: number;
  flashcards: Flashcard[];
  recallQuestions: RecallQuestion[];
  feynman: FeynmanExercise;
}

// ── Study Plan ────────────────────────────────────────────────────

export interface StudyScheduleConfig {
  weeks: number;              // 1..8
  sessionsPerWeek: number;    // 2..7
  minutesPerSession: number;  // 30..120
  startDate: string;          // YYYY-MM-DD
  examDate: string;           // YYYY-MM-DD
}

export interface StudyPlan {
  id: string;
  subjectName: string;
  description: string;
  color: string;              // Tailwind gradient class
  methods: StudyMethod[];
  schedule: StudyScheduleConfig;
  sourcePreview: string;
  generatedBy: 'gemini' | 'offline';
  createdAt: number;
  updatedAt: number;
  lessons: StudyLesson[];
  reviewSessions: ReviewSession[];
}

// ── Settings & User Stats ─────────────────────────────────────────

export interface StudySettings {
  geminiApiKey: string;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
}

export interface StudyStats {
  streakDays: number;
  lastStudyDate?: string;     // YYYY-MM-DD
  totalPomodoros: number;
  totalStudyMinutes: number;
}

// ── Generator Input ───────────────────────────────────────────────

export interface GeneratePlanInput {
  subjectName: string;
  rawContent: string;
  weeks: number;
  sessionsPerWeek: number;
  minutesPerSession: number;
  methods: StudyMethod[];
  sampleId?: string;
}

// ── Context Value ─────────────────────────────────────────────────

export interface StudyContextValue {
  plans: StudyPlan[];
  settings: StudySettings;
  stats: StudyStats;

  addPlan: (plan: StudyPlan) => void;
  deletePlan: (planId: string) => void;
  getPlanById: (planId: string) => StudyPlan | undefined;

  toggleLessonComplete: (planId: string, lessonId: string) => void;
  rateFlashcard: (planId: string, lessonId: string, cardId: string, rating: CardRating) => void;
  updateRecallQuestion: (
    planId: string,
    lessonId: string,
    questionId: string,
    userAnswer: string,
    status: RecallStatus,
  ) => void;
  saveFeynmanSubmission: (
    planId: string,
    lessonId: string,
    explanation: string,
    feedback: FeynmanFeedback,
  ) => void;
  recordPomodoro: (planId: string, lessonId: string, minutes: number) => void;
  saveLessonAudioScript: (planId: string, lessonId: string, scriptMarkdown: string) => void;
  toggleReviewSession: (planId: string, reviewId: string) => void;

  updateSettings: (partial: Partial<StudySettings>) => void;
  resetDemoData: () => void;
}
