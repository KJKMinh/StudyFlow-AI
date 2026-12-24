import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Flame,
  CalendarClock,
  CheckCircle2,
  Plus,
  ArrowRight,
  Repeat,
  Timer,
  Sparkles,
  BookOpen,
  Trash2,
  Clock,
} from 'lucide-react';
import { useStudy } from '../contexts/StudyContext';
import { useAuth } from '../contexts/AuthContext';
import { STUDY_METHODS } from '../types/study';
import { daysBetween, toDateStr } from '../lib/studyGenerator';

export default function Dashboard() {
  const { plans, stats, settings, toggleReviewSession, deletePlan } = useStudy();
  const { user } = useAuth();
  const navigate = useNavigate();

  const today = toDateStr(new Date());

  const {
    totalLessons,
    completedLessons,
    nearestExamDays,
    nearestExamSubject,
    dueReviewsToday,
  } = useMemo(() => {
    let total = 0;
    let done = 0;
    let minDays: number | null = null;
    let minSubject = '';

    const dueReviews: Array<{
      planId: string;
      planName: string;
      planColor: string;
      reviewId: string;
      lessonId: string;
      lessonTitle: string;
      intervalDay: number;
      scheduledDate: string;
      isOverdue: boolean;
    }> = [];

    for (const plan of plans) {
      total += plan.lessons.length;
      done += plan.lessons.filter((l) => l.completed).length;

      const dLeft = daysBetween(today, plan.schedule.examDate);
      if (dLeft >= 0 && (minDays === null || dLeft < minDays)) {
        minDays = dLeft;
        minSubject = plan.subjectName;
      }

      for (const rev of plan.reviewSessions) {
        if (!rev.completed && rev.scheduledDate <= today) {
          dueReviews.push({
            planId: plan.id,
            planName: plan.subjectName,
            planColor: plan.color,
            reviewId: rev.id,
            lessonId: rev.lessonId,
            lessonTitle: rev.lessonTitle,
            intervalDay: rev.intervalDay,
            scheduledDate: rev.scheduledDate,
            isOverdue: rev.scheduledDate < today,
          });
        }
      }
    }

    return {
      totalLessons: total,
      completedLessons: done,
      nearestExamDays: minDays,
      nearestExamSubject: minSubject,
      dueReviewsToday: dueReviews,
    };
  }, [plans, today]);

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/20 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              StudyFlow AI • {settings.geminiApiKey ? 'Gemini 2.5 Flash Active' : 'Smart Offline Mode'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Chào {user?.name || 'bạn'}, sẵn sàng chinh phục kỳ thi chưa?
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Theo dõi tiến độ ôn tập, lịch lặp lại ngắt quãng và lộ trình cá nhân hóa của bạn.
            </p>
          </div>
          <button
            onClick={() => navigate('/create')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo kế hoạch mới
          </button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Exam Countdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Đếm ngược ngày thi
              </span>
              <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <CalendarClock className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold">
              {nearestExamDays !== null ? `${nearestExamDays} ngày` : '—'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
              {nearestExamSubject ? `Môn gần nhất: ${nearestExamSubject}` : 'Chưa có lịch thi nào'}
            </p>
          </motion.div>

          {/* Study Streak */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chuỗi ngày học
              </span>
              <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold">{stats.streakDays} ngày</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tổng thời gian: {Math.floor(stats.totalStudyMinutes / 60)}h {stats.totalStudyMinutes % 60}m
            </p>
          </motion.div>

          {/* Completed Lessons */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bài học hoàn thành
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold">
              {completedLessons}
              <span className="text-lg font-medium text-slate-400"> / {totalLessons}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {totalLessons > 0 ? `${Math.round((completedLessons / totalLessons) * 100)}% tổng lộ trình` : 'Tạo kế hoạch để bắt đầu'}
            </p>
          </motion.div>

          {/* Pomodoros */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Phiên Pomodoro
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
                <Timer className="w-5 h-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold">{stats.totalPomodoros} phiên</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cần ôn hôm nay: {dueReviewsToday.length} mục
            </p>
          </motion.div>
        </div>

        {/* Today's Spaced Repetition Queue */}
        <section className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Repeat className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Cần ôn tập hôm nay</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tự động lọc từ lịch Spaced Repetition (Ngày 1 – 3 – 7 – 14)
                </p>
              </div>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20 w-fit">
              {dueReviewsToday.length} phiên cần ôn
            </span>
          </div>

          {dueReviewsToday.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-dashed border-slate-200 dark:border-white/10 p-6 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium">Tuyệt vời! Bạn không có phiên ôn tập nào tồn đọng hôm nay.</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Hãy tiếp tục học bài mới trong lộ trình bên dưới.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dueReviewsToday.map((item) => (
                <div
                  key={item.reviewId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-violet-500/40 transition-all"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-gradient-to-r ${item.planColor} shrink-0`}
                    >
                      Ngày {item.intervalDay}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{item.lessonTitle}</div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>{item.planName}</span>
                        <span>•</span>
                        <span className={item.isOverdue ? 'text-rose-500 font-medium' : ''}>
                          {item.isOverdue ? `Quá hạn (${item.scheduledDate})` : 'Đến hạn hôm nay'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/plan/${item.planId}/lesson/${item.lessonId}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
                    >
                      Ôn ngay <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={() => toggleReviewSession(item.planId, item.reviewId)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-medium transition-colors cursor-pointer"
                    >
                      Đánh dấu xong
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Study Plans List */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-violet-500" />
              Kế hoạch học tập của bạn ({plans.length})
            </h2>
          </div>

          {plans.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
              <Sparkles className="w-10 h-10 text-violet-500 mx-auto mb-3" />
              <h3 className="text-base font-bold mb-1">Chưa có kế hoạch học tập nào</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5 max-w-md mx-auto">
                Dán bài giảng hoặc chọn bộ đề cương mẫu để AI tự động chia lộ trình theo tuần kèm Flashcard, Active Recall và Feynman.
              </p>
              <button
                onClick={() => navigate('/create')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tạo kế hoạch đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {plans.map((plan) => {
                const doneCount = plan.lessons.filter((l) => l.completed).length;
                const pct =
                  plan.lessons.length > 0
                    ? Math.round((doneCount / plan.lessons.length) * 100)
                    : 0;
                const daysLeft = daysBetween(today, plan.schedule.examDate);
                const nextLesson = plan.lessons.find((l) => !l.completed) ?? plan.lessons[0];

                return (
                  <motion.div
                    key={plan.id}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm hover:border-violet-500/40 transition-all flex flex-col"
                  >
                    {/* Top Gradient Banner */}
                    <div className={`bg-gradient-to-r ${plan.color} px-5 py-4 text-white flex items-start justify-between gap-3`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-white/80 font-medium mb-1">
                          <span>{plan.schedule.weeks} tuần • {plan.lessons.length} bài học</span>
                          <span>•</span>
                          <span>{plan.generatedBy === 'gemini' ? '✦ Gemini AI' : '⚡ Offline Parser'}</span>
                        </div>
                        <h3 className="text-lg font-bold truncate">{plan.subjectName}</h3>
                      </div>
                      <button
                        onClick={() => {
                          if (window.confirm(`Xóa kế hoạch "${plan.subjectName}"?`)) {
                            deletePlan(plan.id);
                          }
                        }}
                        title="Xóa kế hoạch"
                        className="p-1.5 rounded-lg bg-black/15 hover:bg-black/30 text-white/80 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Body */}
                    <div className="p-5 flex-1 flex flex-col gap-4">
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {plan.description}
                      </p>

                      {/* Methods badges */}
                      <div className="flex flex-wrap gap-1.5">
                        {plan.methods.map((m) => (
                          <span
                            key={m}
                            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${STUDY_METHODS[m].badgeColor}`}
                          >
                            {STUDY_METHODS[m].shortLabel}
                          </span>
                        ))}
                      </div>

                      {/* Progress Bar */}
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Tiến độ: {doneCount}/{plan.lessons.length} bài
                          </span>
                          <span className="font-bold text-violet-600 dark:text-violet-400">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${plan.color} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Footer actions */}
                      <div className="pt-2 mt-auto border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Clock className="w-3.5 h-3.5" />
                          {daysLeft >= 0 ? `Còn ${daysLeft} ngày đến thi` : 'Đã qua ngày thi'}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/plan/${plan.id}`}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          >
                            Xem lộ trình
                          </Link>
                          {nextLesson && (
                            <Link
                              to={`/plan/${plan.id}/lesson/${nextLesson.id}`}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-colors"
                            >
                              Học tiếp <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
