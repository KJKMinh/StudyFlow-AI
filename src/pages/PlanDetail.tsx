import React, { useState, useMemo } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  Repeat,
  Layers,
  Brain,
  MessageSquareText,
  Sparkles,
  Info,
} from 'lucide-react';
import { useStudy } from '../contexts/StudyContext';
import { STUDY_METHODS } from '../types/study';
import { daysBetween, toDateStr } from '../lib/studyGenerator';

const DAY_LABELS = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

export default function PlanDetail() {
  const { planId } = useParams<{ planId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { getPlanById, toggleLessonComplete, toggleReviewSession } = useStudy();

  const [viewMode, setViewMode] = useState<'timeline' | 'spaced'>('timeline');

  const plan = planId ? getPlanById(planId) : undefined;
  const navState = location.state as {
    justCreated?: boolean;
    usedGemini?: boolean;
    fallbackNotice?: string;
  } | null;

  const today = toDateStr(new Date());

  const lessonsByWeek = useMemo(() => {
    if (!plan) return [];
    const map = new Map<number, typeof plan.lessons>();
    for (const l of plan.lessons) {
      const arr = map.get(l.week) ?? [];
      arr.push(l);
      map.set(l.week, arr);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [plan]);

  if (!plan) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center p-8 text-center">
        <h2 className="text-xl font-bold mb-2">Không tìm thấy kế hoạch học tập</h2>
        <p className="text-sm text-slate-500 mb-4">Kế hoạch có thể đã bị xóa hoặc đường dẫn không hợp lệ.</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-semibold cursor-pointer"
        >
          Về trang tổng quan
        </button>
      </div>
    );
  }

  const doneLessons = plan.lessons.filter((l) => l.completed).length;
  const progressPct = plan.lessons.length > 0 ? Math.round((doneLessons / plan.lessons.length) * 100) : 0;
  const daysLeft = daysBetween(today, plan.schedule.examDate);
  const doneReviews = plan.reviewSessions.filter((r) => r.completed).length;

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100 py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Dashboard
        </Link>

        {/* Optional notice right after generation */}
        {navState?.fallbackNotice && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>{navState.fallbackNotice}</span>
          </div>
        )}

        {/* Hero Card */}
        <div className={`rounded-3xl bg-gradient-to-br ${plan.color} p-6 sm:p-8 text-white shadow-xl`}>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {plan.generatedBy === 'gemini' ? 'Tạo bởi Gemini 2.5 Flash' : 'Tạo bởi Smart Offline Parser'}
                <span>•</span>
                <span>{plan.schedule.weeks} tuần ({plan.schedule.sessionsPerWeek} buổi/tuần)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{plan.subjectName}</h1>
              <p className="text-sm text-white/85 leading-relaxed">{plan.description}</p>
            </div>

            <div className="bg-black/20 backdrop-blur-md rounded-2xl p-4 min-w-[200px] space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs text-white/80">
                <span>Tiến độ tổng</span>
                <span className="font-bold text-white">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/80 pt-1">
                <span>{doneLessons}/{plan.lessons.length} bài học</span>
                <span>{daysLeft >= 0 ? `Còn ${daysLeft} ngày thi` : 'Đã qua ngày thi'}</span>
              </div>
            </div>
          </div>

          {/* Active methods row */}
          <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-white/15">
            {plan.methods.map((m) => (
              <span
                key={m}
                className="text-xs font-semibold px-3 py-1 rounded-full bg-white/15 text-white backdrop-blur-sm"
              >
                {STUDY_METHODS[m].shortLabel}
              </span>
            ))}
          </div>
        </div>

        {/* View switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-white/10">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Lộ trình theo Tuần ({plan.lessons.length} bài)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('spaced')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'spaced'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Lịch Spaced Repetition ({doneReviews}/{plan.reviewSessions.length})
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Mục tiêu thi: <strong className="text-slate-700 dark:text-slate-200">{plan.schedule.examDate}</strong>
          </div>
        </div>

        {/* ── TIMELINE VIEW ── */}
        {viewMode === 'timeline' && (
          <div className="space-y-6">
            {lessonsByWeek.map(([weekNum, weekLessons]) => (
              <div
                key={weekNum}
                className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-violet-600 text-white text-xs">
                      Tuần {weekNum}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium text-xs">
                      {weekLessons.filter((l) => l.completed).length}/{weekLessons.length} bài đã xong
                    </span>
                  </h2>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {weekLessons.map((lesson) => {
                    const isToday = lesson.scheduledDate === today;
                    return (
                      <div
                        key={lesson.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleLessonComplete(plan.id, lesson.id)}
                            title={lesson.completed ? 'Đánh dấu chưa xong' : 'Đánh dấu đã hoàn thành'}
                            className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
                          >
                            {lesson.completed ? (
                              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                            ) : (
                              <Circle className="w-6 h-6" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                              <span className="font-semibold text-violet-600 dark:text-violet-400">
                                Bài {lesson.order}
                              </span>
                              <span>•</span>
                              <span>
                                {DAY_LABELS[lesson.dayOfWeek]} ({lesson.scheduledDate})
                              </span>
                              {isToday && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold">
                                  Hôm nay
                                </span>
                              )}
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {lesson.estimatedMinutes} phút
                              </span>
                            </div>

                            <h3
                              className={`text-base font-bold leading-snug ${
                                lesson.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''
                              }`}
                            >
                              {lesson.title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                              {lesson.summary}
                            </p>

                            {/* Quick counts of study modules */}
                            <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {plan.methods.includes('flashcard') && (
                                <span className="inline-flex items-center gap-1">
                                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                                  {lesson.flashcards.length} thẻ
                                </span>
                              )}
                              {plan.methods.includes('active_recall') && (
                                <span className="inline-flex items-center gap-1">
                                  <Brain className="w-3.5 h-3.5 text-amber-500" />
                                  {lesson.recallQuestions.length} câu hỏi
                                </span>
                              )}
                              {plan.methods.includes('feynman') && (
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquareText className="w-3.5 h-3.5 text-emerald-500" />
                                  {lesson.feynman.feedback
                                    ? `Feynman: ${lesson.feynman.feedback.score}/100`
                                    : '1 bài Feynman'}
                                </span>
                              )}
                              {lesson.pomodoroCount > 0 && (
                                <span>🍅 {lesson.pomodoroCount} phiên</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <Link
                          to={`/plan/${plan.id}/lesson/${lesson.id}`}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0 transition-colors"
                        >
                          {lesson.completed ? 'Ôn lại bài' : 'Bắt đầu học'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── SPACED REPETITION VIEW ── */}
        {viewMode === 'spaced' && (
          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm">
            {plan.reviewSessions.length === 0 ? (
              <div className="text-center py-8 text-sm text-slate-500">
                Kế hoạch này không bật phương pháp Spaced Repetition.
              </div>
            ) : (
              <div className="space-y-2.5">
                {plan.reviewSessions.map((rev) => {
                  const isDue = !rev.completed && rev.scheduledDate <= today;
                  return (
                    <div
                      key={rev.id}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        rev.completed
                          ? 'bg-slate-50/50 dark:bg-white/[0.02] border-slate-200/70 dark:border-white/5 opacity-70'
                          : isDue
                            ? 'bg-purple-500/10 border-purple-500/35'
                            : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleReviewSession(plan.id, rev.id)}
                          className="shrink-0 text-slate-400 hover:text-emerald-500 cursor-pointer"
                        >
                          {rev.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <span className="px-2.5 py-0.5 rounded-lg bg-purple-600/15 text-purple-600 dark:text-purple-300 text-xs font-bold shrink-0">
                          Mốc Ngày {rev.intervalDay}
                        </span>
                        <div className="min-w-0">
                          <div className={`text-sm font-semibold truncate ${rev.completed ? 'line-through' : ''}`}>
                            {rev.lessonTitle}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Lịch ôn: {rev.scheduledDate}
                            {isDue && (
                              <span className="ml-2 text-purple-600 dark:text-purple-300 font-semibold">
                                • Đến hạn ôn tập
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Link
                        to={`/plan/${plan.id}/lesson/${rev.lessonId}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-violet-600 hover:text-white hover:border-violet-600 text-xs font-semibold transition-colors shrink-0 w-fit"
                      >
                        Mở bài ôn <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
