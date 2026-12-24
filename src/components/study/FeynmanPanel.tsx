import React, { useState } from 'react';
import {
  MessageSquareText,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { StudyLesson, FeynmanFeedback } from '../../types/study';
import { evaluateFeynman } from '../../lib/studyGenerator';

interface FeynmanPanelProps {
  lesson: StudyLesson;
  geminiApiKey?: string;
  onSaveSubmission: (explanation: string, feedback: FeynmanFeedback) => void;
}

export default function FeynmanPanel({
  lesson,
  geminiApiKey,
  onSaveSubmission,
}: FeynmanPanelProps) {
  const [explanation, setExplanation] = useState(lesson.feynman.userExplanation ?? '');
  const [evaluating, setEvaluating] = useState(false);
  const [showModel, setShowModel] = useState(false);

  const feedback = lesson.feynman.feedback;

  const handleEvaluate = async () => {
    if (explanation.trim().length < 15) return;
    setEvaluating(true);
    try {
      const fb = await evaluateFeynman(lesson, explanation.trim(), geminiApiKey);
      onSaveSubmission(explanation.trim(), fb);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Prompt banner */}
      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
            <MessageSquareText className="w-5 h-5" />
            Kỹ thuật Feynman • Giảng lại để hiểu sâu
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/70 dark:bg-black/30 text-emerald-700 dark:text-emerald-300">
            {geminiApiKey ? '✦ Chấm bằng Gemini AI' : '⚡ Phân tích độ phủ từ khóa'}
          </span>
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Chủ đề: {lesson.feynman.concept}
        </h3>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {lesson.feynman.prompt}
        </p>
      </div>

      {/* Writing Area */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm space-y-4">
        <label className="block text-sm font-semibold">
          Bài giảng giải của bạn (hãy viết như đang giải thích cho học sinh cấp 2):
        </label>
        <textarea
          rows={6}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Bắt đầu bằng cách giải thích đơn giản khái niệm này là gì, hoạt động ra sao và lấy 1 ví dụ thực tế..."
          className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-emerald-500 text-sm leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            {explanation.trim().split(/\s+/).filter(Boolean).length} từ (tối thiểu ~15 ký tự để đánh giá)
          </span>
          <button
            type="button"
            disabled={evaluating || explanation.trim().length < 15}
            onClick={handleEvaluate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            {evaluating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Đang phân tích...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Đánh giá & Tìm lỗ hổng
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Result */}
      {feedback && (
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Kết quả đánh giá ({feedback.evaluatedBy === 'gemini' ? 'Gemini 2.5 Flash' : 'Offline Keyword Analyzer'})
              </div>
              <p className="text-sm font-medium mt-1 text-slate-800 dark:text-slate-200">
                {feedback.summary}
              </p>
            </div>
            <div
              className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shrink-0 font-extrabold text-xl border ${
                feedback.score >= 80
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : feedback.score >= 55
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
              }`}
            >
              <span>{feedback.score}</span>
              <span className="text-[10px] font-medium opacity-75">/100</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-4 h-4" /> Ý cốt lõi đã giải thích tốt ({feedback.coveredKeywords.length})
              </div>
              {feedback.coveredKeywords.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa khớp từ khóa trọng tâm nào.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {feedback.coveredKeywords.map((kw, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-4 h-4" /> Lỗ hổng / Ý còn thiếu ({feedback.missingKeywords.length})
              </div>
              {feedback.missingKeywords.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  Bạn không bỏ sót khái niệm trọng tâm nào!
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {feedback.missingKeywords.map((kw, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-800 dark:text-rose-200 font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {feedback.suggestions.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Gợi ý cải thiện
              </div>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {feedback.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Model Explanation */}
      <div className="rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowModel((s) => !s)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 cursor-pointer"
        >
          <span>Tham khảo đoạn giải thích mẫu</span>
          {showModel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showModel && (
          <div className="px-5 pb-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200/70 dark:border-white/10 pt-3">
            {lesson.feynman.modelExplanation}
          </div>
        )}
      </div>
    </div>
  );
}
