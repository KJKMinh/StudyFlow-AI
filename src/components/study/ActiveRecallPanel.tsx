import React, { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, RotateCcw, Brain } from 'lucide-react';
import type { RecallQuestion, RecallStatus } from '../../types/study';

interface ActiveRecallPanelProps {
  questions: RecallQuestion[];
  onSaveAnswer: (questionId: string, userAnswer: string, status: RecallStatus) => void;
}

export default function ActiveRecallPanel({
  questions,
  onSaveAnswer,
}: ActiveRecallPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, q.userAnswer ?? ''])),
  );
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  if (questions.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Chưa có câu hỏi Active Recall cho bài học này.
      </div>
    );
  }

  const rememberedCount = questions.filter((q) => q.status === 'remembered').length;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
        <div className="flex items-center gap-2.5">
          <Brain className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <div className="text-sm font-bold text-amber-800 dark:text-amber-200">
              Gợi nhớ chủ động (Active Recall)
            </div>
            <div className="text-xs text-amber-700/80 dark:text-amber-300/80">
              Hãy cố gắng tự viết lại câu trả lời từ trí nhớ trước khi bấm xem đáp án chuẩn.
            </div>
          </div>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/70 dark:bg-black/30 text-amber-700 dark:text-amber-300 shrink-0">
          {rememberedCount}/{questions.length} đã nhớ
        </span>
      </div>

      {questions.map((q, idx) => {
        const isShown = !!revealed[q.id];
        const draft = drafts[q.id] ?? '';

        return (
          <div
            key={q.id}
            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-violet-600/15 text-violet-600 dark:text-violet-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  Q{idx + 1}
                </span>
                <h3 className="text-base font-bold leading-snug">{q.question}</h3>
              </div>

              {q.status === 'remembered' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhớ
                </span>
              )}
              {q.status === 'needs_review' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                  <RotateCcw className="w-3.5 h-3.5" /> Cần xem lại
                </span>
              )}
            </div>

            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
              placeholder="Gõ nhanh những gì bạn nhớ được (gạch đầu dòng các ý chính)..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-violet-500 text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-xs font-semibold transition-colors cursor-pointer"
              >
                {isShown ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Ẩn đáp án chuẩn
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Hiện đáp án chuẩn
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSaveAnswer(q.id, draft, 'needs_review')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    q.status === 'needs_review'
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'border-amber-500/30 text-amber-600 dark:text-amber-300 hover:bg-amber-500/15'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Cần xem lại
                </button>
                <button
                  type="button"
                  onClick={() => onSaveAnswer(q.id, draft, 'remembered')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    q.status === 'remembered'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhớ
                </button>
              </div>
            </div>

            {isShown && (
              <div className="mt-2 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Đáp án chuẩn
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
                  {q.expectedAnswer}
                </p>
                {q.keyPoints.length > 0 && (
                  <div className="pt-2 border-t border-emerald-500/20">
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mb-1.5">
                      Các ý trọng tâm cần có:
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {q.keyPoints.map((kp, i) => (
                        <li key={i}>{kp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
