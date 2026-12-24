import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type {
  StudyPlan,
  StudySettings,
  StudyStats,
  CardRating,
  RecallStatus,
  FeynmanFeedback,
  StudyContextValue,
} from '../types/study';
import { studyStorage, DEFAULT_STATS } from '../lib/studyStorage';
import { buildSeedDemoPlan, addDays, toDateStr } from '../lib/studyGenerator';

const StudyContext = createContext<StudyContextValue | undefined>(undefined);

const RATING_DELTAS: Record<CardRating, { masteryDelta: number; nextDays: number }> = {
  again: { masteryDelta: -25, nextDays: 1 },
  hard: { masteryDelta: 10, nextDays: 1 },
  good: { masteryDelta: 25, nextDays: 3 },
  easy: { masteryDelta: 40, nextDays: 7 },
};

export function StudyProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [settings, setSettings] = useState<StudySettings>(() => studyStorage.getSettings());
  const [stats, setStats] = useState<StudyStats>(() => studyStorage.getStats());

  // Initialize plans on mount (seed 1 rich demo plan on first visit)
  useEffect(() => {
    if (!studyStorage.isSeeded()) {
      const seedPlan = buildSeedDemoPlan();
      studyStorage.savePlans([seedPlan]);
      studyStorage.markSeeded();
      setPlans([seedPlan]);
    } else {
      setPlans(studyStorage.getPlans());
    }
  }, []);

  const persistPlans = useCallback((updater: (prev: StudyPlan[]) => StudyPlan[]) => {
    setPlans((prev) => {
      const next = updater(prev);
      studyStorage.savePlans(next);
      return next;
    });
  }, []);

  const bumpStreak = useCallback((extraMinutes = 0, extraPomodoros = 0) => {
    const today = toDateStr(new Date());
    setStats((prev) => {
      let streakDays = prev.streakDays;
      if (prev.lastStudyDate !== today) {
        const yesterday = addDays(today, -1);
        streakDays = prev.lastStudyDate === yesterday ? prev.streakDays + 1 : Math.max(1, prev.streakDays);
      }
      const next: StudyStats = {
        streakDays,
        lastStudyDate: today,
        totalPomodoros: prev.totalPomodoros + extraPomodoros,
        totalStudyMinutes: prev.totalStudyMinutes + extraMinutes,
      };
      studyStorage.saveStats(next);
      return next;
    });
  }, []);

  const addPlan = useCallback(
    (plan: StudyPlan) => {
      persistPlans((prev) => [plan, ...prev]);
    },
    [persistPlans],
  );

  const deletePlan = useCallback(
    (planId: string) => {
      persistPlans((prev) => prev.filter((p) => p.id !== planId));
    },
    [persistPlans],
  );

  const getPlanById = useCallback(
    (planId: string) => plans.find((p) => p.id === planId),
    [plans],
  );

  const toggleLessonComplete = useCallback(
    (planId: string, lessonId: string) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) => {
              if (les.id !== lessonId) return les;
              const nextDone = !les.completed;
              return {
                ...les,
                completed: nextDone,
                completedAt: nextDone ? Date.now() : undefined,
              };
            }),
          };
        }),
      );
      bumpStreak(15, 0);
    },
    [persistPlans, bumpStreak],
  );

  const rateFlashcard = useCallback(
    (planId: string, lessonId: string, cardId: string, rating: CardRating) => {
      const today = toDateStr(new Date());
      const { masteryDelta, nextDays } = RATING_DELTAS[rating];
      const nextReviewDate = addDays(today, nextDays);

      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) => {
              if (les.id !== lessonId) return les;
              return {
                ...les,
                flashcards: les.flashcards.map((fc) => {
                  if (fc.id !== cardId) return fc;
                  const nextMastery =
                    rating === 'again'
                      ? Math.max(0, fc.mastery + masteryDelta)
                      : Math.min(100, fc.mastery + masteryDelta);
                  return {
                    ...fc,
                    mastery: nextMastery,
                    lastRating: rating,
                    nextReviewDate,
                    reviewCount: fc.reviewCount + 1,
                  };
                }),
              };
            }),
          };
        }),
      );
      bumpStreak(2, 0);
    },
    [persistPlans, bumpStreak],
  );

  const updateRecallQuestion = useCallback(
    (
      planId: string,
      lessonId: string,
      questionId: string,
      userAnswer: string,
      status: RecallStatus,
    ) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) => {
              if (les.id !== lessonId) return les;
              return {
                ...les,
                recallQuestions: les.recallQuestions.map((q) =>
                  q.id === questionId ? { ...q, userAnswer, status } : q,
                ),
              };
            }),
          };
        }),
      );
      bumpStreak(5, 0);
    },
    [persistPlans, bumpStreak],
  );

  const saveFeynmanSubmission = useCallback(
    (
      planId: string,
      lessonId: string,
      explanation: string,
      feedback: FeynmanFeedback,
    ) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) => {
              if (les.id !== lessonId) return les;
              return {
                ...les,
                feynman: {
                  ...les.feynman,
                  userExplanation: explanation,
                  feedback,
                },
              };
            }),
          };
        }),
      );
      bumpStreak(10, 0);
    },
    [persistPlans, bumpStreak],
  );

  const recordPomodoro = useCallback(
    (planId: string, lessonId: string, minutes: number) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) =>
              les.id === lessonId
                ? { ...les, pomodoroCount: les.pomodoroCount + 1 }
                : les,
            ),
          };
        }),
      );
      bumpStreak(minutes, 1);
    },
    [persistPlans, bumpStreak],
  );

  const saveLessonAudioScript = useCallback(
    (planId: string, lessonId: string, scriptMarkdown: string) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            lessons: plan.lessons.map((les) =>
              les.id === lessonId ? { ...les, audioScriptMarkdown: scriptMarkdown } : les,
            ),
          };
        }),
      );
    },
    [persistPlans],
  );

  const toggleReviewSession = useCallback(
    (planId: string, reviewId: string) => {
      persistPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== planId) return plan;
          return {
            ...plan,
            updatedAt: Date.now(),
            reviewSessions: plan.reviewSessions.map((r) =>
              r.id === reviewId
                ? {
                    ...r,
                    completed: !r.completed,
                    completedAt: !r.completed ? Date.now() : undefined,
                  }
                : r,
            ),
          };
        }),
      );
      bumpStreak(10, 0);
    },
    [persistPlans, bumpStreak],
  );

  const updateSettings = useCallback((partial: Partial<StudySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      studyStorage.saveSettings(next);
      return next;
    });
  }, []);

  const resetDemoData = useCallback(() => {
    const currentKey = settings.geminiApiKey;
    studyStorage.clearAll();
    const seedPlan = buildSeedDemoPlan();
    studyStorage.savePlans([seedPlan]);
    studyStorage.markSeeded();
    const nextSettings: StudySettings = {
      geminiApiKey: currentKey,
      pomodoroWorkMinutes: 25,
      pomodoroBreakMinutes: 5,
    };
    studyStorage.saveSettings(nextSettings);
    studyStorage.saveStats(DEFAULT_STATS);
    setPlans([seedPlan]);
    setSettings(nextSettings);
    setStats(DEFAULT_STATS);
  }, [settings.geminiApiKey]);

  return (
    <StudyContext.Provider
      value={{
        plans,
        settings,
        stats,
        addPlan,
        deletePlan,
        getPlanById,
        toggleLessonComplete,
        rateFlashcard,
        updateRecallQuestion,
        saveFeynmanSubmission,
        recordPomodoro,
        saveLessonAudioScript,
        toggleReviewSession,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
