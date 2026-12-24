import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Upload,
  Sparkles,
  Check,
  ArrowRight,
  ArrowLeft,
  Clock,
  Calendar,
  Layers,
  Timer,
  Brain,
  MessageSquareText,
  Repeat,
  Loader2,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { SAMPLE_LECTURES } from '../data/sampleLectures';
import { ALL_STUDY_METHODS, STUDY_METHODS, type StudyMethod } from '../types/study';
import { generateStudyPlan } from '../lib/studyGenerator';
import { useStudy } from '../contexts/StudyContext';

const METHOD_ICONS: Record<StudyMethod, React.ElementType> = {
  flashcard: Layers,
  pomodoro: Timer,
  active_recall: Brain,
  feynman: MessageSquareText,
  spaced_repetition: Repeat,
};

const LOADING_STEPS = [
  'Đang đọc và tách cấu trúc chương mục bài giảng...',
  'Phân bổ thời lượng học tối ưu theo số tuần ôn thi...',
  'Trích xuất từ khóa cốt lõi & tạo bộ Flashcard 2 mặt...',
  'Biên soạn câu hỏi Active Recall & bài tập Feynman...',
  'Tính toán lịch ôn tập Spaced Repetition (Ngày 1 - 3 - 7 - 14)...',
];

export default function CreatePlan() {
  const navigate = useNavigate();
  const { addPlan, settings } = useStudy();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [subjectName, setSubjectName] = useState('');
  const [rawContent, setRawContent] = useState('');
  const [selectedSampleId, setSelectedSampleId] = useState<string | undefined>(undefined);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // Step 2 state
  const [weeks, setWeeks] = useState(3);
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);
  const [minutesPerSession, setMinutesPerSession] = useState(60);
  const [methods, setMethods] = useState<StudyMethod[]>([
    'flashcard',
    'pomodoro',
    'active_recall',
    'feynman',
    'spaced_repetition',
  ]);

  // Step 3 state
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectSample = (sampleId: string) => {
    const found = SAMPLE_LECTURES.find((s) => s.id === sampleId);
    if (!found) return;
    setSelectedSampleId(found.id);
    setSubjectName(found.subjectName);
    setRawContent(found.rawMarkdown);
    setUploadedFileName(null);
    setErrorMsg(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setRawContent(text);
      setUploadedFileName(file.name);
      setSelectedSampleId(undefined);
      if (!subjectName.trim()) {
        setSubjectName(file.name.replace(/\.(txt|md|markdown)$/i, ''));
      }
      setErrorMsg(null);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const toggleMethod = (m: StudyMethod) => {
    setMethods((prev) =>
      prev.includes(m)
        ? prev.length > 1
          ? prev.filter((x) => x !== m)
          : prev
        : [...prev, m],
    );
  };

  const canProceedStep1 = subjectName.trim().length >= 2 && rawContent.trim().length >= 30;

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setLoadingStepIdx(0);

    // Animate progress steps nicely
    const interval = setInterval(() => {
      setLoadingStepIdx((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 550);

    try {
      const result = await generateStudyPlan(
        {
          subjectName: subjectName.trim(),
          rawContent: rawContent.trim(),
          weeks,
          sessionsPerWeek,
          minutesPerSession,
          methods,
          sampleId: selectedSampleId,
        },
        settings.geminiApiKey,
      );

      // Ensure user sees the final animation beat
      await new Promise((r) => setTimeout(r, 600));
      clearInterval(interval);

      addPlan(result.plan);
      navigate(`/plan/${result.plan.id}`, {
        state: {
          justCreated: true,
          usedGemini: result.usedGemini,
          fallbackNotice: result.fallbackNotice,
        },
      });
    } catch (err) {
      clearInterval(interval);
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo lộ trình.');
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100 py-8 px-5 sm:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-violet-500" />
            Tạo Kế Hoạch Học Tập Cá Nhân Hóa
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Chỉ cần 3 bước: nhập bài giảng → chọn quỹ thời gian & phương pháp → nhận lộ trình ôn thi chi tiết.
          </p>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { num: 1, title: '1. Nhập bài giảng' },
            { num: 2, title: '2. Thời gian & Phương pháp' },
            { num: 3, title: '3. Khởi tạo lộ trình' },
          ].map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={`rounded-xl px-4 py-3 border flex items-center gap-2.5 transition-all ${
                  active
                    ? 'bg-violet-600/10 border-violet-500 text-violet-700 dark:text-violet-300 font-semibold'
                    : done
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-medium'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-white/10 text-slate-400'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                </div>
                <span className="text-xs sm:text-sm truncate">{s.title}</span>
              </div>
            );
          })}
        </div>

        {/* Wizard Content Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm">
          <AnimatePresence mode="wait">
            {/* ── STEP 1 ── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-6"
              >
                {/* Sample Lectures Quick Pick */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                    Chọn nhanh 1 trong 3 bộ bài giảng mẫu (Demo tức thì)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {SAMPLE_LECTURES.map((sample) => {
                      const isSel = selectedSampleId === sample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleSelectSample(sample.id)}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isSel
                              ? 'border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20'
                              : 'border-slate-200 dark:border-white/10 hover:border-violet-400/60 bg-slate-50/70 dark:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                              {sample.shortTag}
                            </span>
                            {isSel && <Check className="w-4 h-4 text-violet-500 shrink-0" />}
                          </div>
                          <div className="font-bold text-sm mt-1">{sample.subjectName}</div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                            {sample.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subject Name */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Tên môn học / Chủ đề ôn thi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="Ví dụ: Cấu trúc dữ liệu & Giải thuật, Kinh tế vi mô..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-violet-500 text-sm"
                  />
                </div>

                {/* Paste or Upload Content */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-sm font-semibold flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-violet-500" />
                      Nội dung bài giảng (Text / Markdown) <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {uploadedFileName && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                          Đã tải: {uploadedFileName}
                        </span>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".txt,.md,.markdown"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-white/10 hover:bg-violet-500/15 hover:text-violet-600 dark:hover:text-violet-300 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Tải file .txt / .md
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={9}
                    value={rawContent}
                    onChange={(e) => {
                      setRawContent(e.target.value);
                      setSelectedSampleId(undefined);
                    }}
                    placeholder="Dán đề cương, ghi chú bài giảng hoặc nội dung Markdown (dùng # Chương 1, ## Mục 1... để tách bài chính xác hơn)..."
                    className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-violet-500 text-sm font-mono leading-relaxed"
                  />
                  <div className="flex justify-between text-xs text-slate-400 mt-1.5">
                    <span>Mẹo: Dùng tiêu đề `#` hoặc `##` giúp hệ thống chia bài học chuẩn xác hơn.</span>
                    <span>{rawContent.length.toLocaleString()} ký tự</span>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={!canProceedStep1}
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all cursor-pointer"
                  >
                    Tiếp tục: Chọn thời gian & phương pháp
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-7"
              >
                {/* Schedule sliders */}
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5 text-violet-500" />
                    Thiết lập quỹ thời gian ôn tập
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                      <div className="flex justify-between text-xs font-semibold mb-2">
                        <span className="text-slate-500 dark:text-slate-400">Số tuần ôn tập</span>
                        <span className="text-violet-600 dark:text-violet-400">{weeks} tuần</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={8}
                        value={weeks}
                        onChange={(e) => setWeeks(Number(e.target.value))}
                        className="w-full accent-violet-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>1 tuần (cấp tốc)</span>
                        <span>8 tuần</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                      <div className="flex justify-between text-xs font-semibold mb-2">
                        <span className="text-slate-500 dark:text-slate-400">Số buổi / tuần</span>
                        <span className="text-violet-600 dark:text-violet-400">{sessionsPerWeek} buổi</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={7}
                        value={sessionsPerWeek}
                        onChange={(e) => setSessionsPerWeek(Number(e.target.value))}
                        className="w-full accent-violet-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>2 buổi</span>
                        <span>Mỗi ngày (7)</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                      <div className="flex justify-between text-xs font-semibold mb-2">
                        <span className="text-slate-500 dark:text-slate-400">Thời lượng / buổi</span>
                        <span className="text-violet-600 dark:text-violet-400">{minutesPerSession} phút</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={120}
                        step={15}
                        value={minutesPerSession}
                        onChange={(e) => setMinutesPerSession(Number(e.target.value))}
                        className="w-full accent-violet-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>30 phút</span>
                        <span>120 phút</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Study Methods multi-select */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <Brain className="w-5 h-5 text-violet-500" />
                      Chọn phương pháp học kết hợp ({methods.length}/5)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMethods([...ALL_STUDY_METHODS])}
                      className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      Chọn tất cả
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ALL_STUDY_METHODS.map((m) => {
                      const meta = STUDY_METHODS[m];
                      const Icon = METHOD_ICONS[m];
                      const selected = methods.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleMethod(m)}
                          className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                            selected
                              ? 'border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/30'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/20'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-violet-600 text-white'
                                : 'bg-slate-200/80 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm">{meta.label}</span>
                              <div
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                  selected
                                    ? 'bg-violet-600 border-violet-600 text-white'
                                    : 'border-slate-300 dark:border-white/20'
                                }`}
                              >
                                {selected && <Check className="w-3.5 h-3.5" />}
                              </div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              {meta.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-sm font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm cursor-pointer"
                  >
                    Xem trước & Khởi tạo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 3 ── */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-6"
              >
                {isGenerating ? (
                  <div className="py-10 flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-violet-600/30 mb-6">
                      <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                    <h2 className="text-xl font-bold mb-2">
                      {settings.geminiApiKey
                        ? 'Gemini 2.5 Flash đang thiết kế lộ trình cho bạn...'
                        : 'Smart Offline Parser đang phân tích bài giảng...'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                      Quá trình này chỉ mất vài giây.
                    </p>

                    <div className="w-full max-w-md space-y-2.5 text-left">
                      {LOADING_STEPS.map((label, idx) => {
                        const done = idx < loadingStepIdx;
                        const active = idx === loadingStepIdx;
                        return (
                          <div
                            key={label}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-xs transition-all ${
                              active
                                ? 'bg-violet-500/10 border-violet-500/40 text-violet-700 dark:text-violet-300 font-semibold'
                                : done
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 text-slate-400'
                            }`}
                          >
                            {done ? (
                              <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : active ? (
                              <Loader2 className="w-4 h-4 animate-spin text-violet-500 shrink-0" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-current shrink-0 opacity-40" />
                            )}
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
                            Xác nhận cấu hình kế hoạch
                          </div>
                          <h2 className="text-xl font-bold mt-1 flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-violet-500" />
                            {subjectName}
                          </h2>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                            settings.geminiApiKey
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {settings.geminiApiKey ? '✦ Chế độ Gemini 2.5 Flash' : '⚡ Chế độ Smart Offline'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-3 pt-2">
                        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10">
                          <div className="text-[11px] text-slate-500">Thời gian ôn</div>
                          <div className="font-bold text-sm mt-0.5">{weeks} tuần</div>
                        </div>
                        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10">
                          <div className="text-[11px] text-slate-500">Tần suất</div>
                          <div className="font-bold text-sm mt-0.5">{sessionsPerWeek} buổi / tuần</div>
                        </div>
                        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10">
                          <div className="text-[11px] text-slate-500">Thời lượng</div>
                          <div className="font-bold text-sm mt-0.5 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-violet-500" /> {minutesPerSession} phút
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                          Phương pháp áp dụng:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {methods.map((m) => (
                            <span
                              key={m}
                              className={`text-xs font-medium px-3 py-1 rounded-full border ${STUDY_METHODS[m].badgeColor}`}
                            >
                              {STUDY_METHODS[m].label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {!settings.geminiApiKey && (
                      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                        <div>
                          Bạn chưa nhập Gemini API Key, nên hệ thống sẽ dùng <strong>Smart Offline Parser</strong> để tách trực tiếp bài giảng và tạo đầy đủ Flashcard, Active Recall, Feynman & Spaced Repetition. Bạn có thể thêm API Key bất cứ lúc nào tại mục <strong>Cài đặt</strong>.
                        </div>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-sm font-medium cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" /> Quay lại
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerate}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        Tạo Lộ Trình Học Tập Ngay
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
