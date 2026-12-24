import type { StudyPlan, StudySettings, StudyStats } from '../types/study';

const KEYS = {
  PLANS: 'studyflow_plans',
  SETTINGS: 'studyflow_settings',
  STATS: 'studyflow_stats',
  SEEDED: 'studyflow_seeded',
} as const;

export const DEFAULT_SETTINGS: StudySettings = {
  geminiApiKey: '',
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
};

export const DEFAULT_STATS: StudyStats = {
  streakDays: 3,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  totalPomodoros: 6,
  totalStudyMinutes: 150,
};

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export const studyStorage = {
  getPlans: (): StudyPlan[] => loadJSON<StudyPlan[]>(KEYS.PLANS, []),
  savePlans: (plans: StudyPlan[]) => saveJSON(KEYS.PLANS, plans),

  getSettings: (): StudySettings => ({
    ...DEFAULT_SETTINGS,
    ...loadJSON<Partial<StudySettings>>(KEYS.SETTINGS, {}),
  }),
  saveSettings: (settings: StudySettings) => saveJSON(KEYS.SETTINGS, settings),

  getStats: (): StudyStats => ({
    ...DEFAULT_STATS,
    ...loadJSON<Partial<StudyStats>>(KEYS.STATS, {}),
  }),
  saveStats: (stats: StudyStats) => saveJSON(KEYS.STATS, stats),

  isSeeded: (): boolean => localStorage.getItem(KEYS.SEEDED) === '1',
  markSeeded: () => localStorage.setItem(KEYS.SEEDED, '1'),

  clearAll: () => {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  },
};
