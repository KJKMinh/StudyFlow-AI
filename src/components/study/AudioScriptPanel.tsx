import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Sparkles,
  Copy,
  Check,
  Download,
  Play,
  Pause,
  Loader2,
  Edit3,
  Eye,
  Save,
} from 'lucide-react';
import type { StudyPlan, StudyLesson } from '../../types/study';
import {
  generateAudioScript,
  generateAudioScriptOffline,
  downloadMarkdownFile,
  parseAudioScriptToChunks,
} from '../../lib/audioScript';
import { useAudio } from '../../contexts/AudioContext';

interface AudioScriptPanelProps {
  plan: StudyPlan;
  lesson: StudyLesson;
  geminiApiKey?: string;
  onSaveScript: (scriptMarkdown: string) => void;
}

export default function AudioScriptPanel({
  plan,
  lesson,
  geminiApiKey,
  onSaveScript,
}: AudioScriptPanelProps) {
  const {
    currentTrack,
    currentChunkIndex,
    isPlaying,
    playLessonWithScript,
    togglePlayPause,
    jumpToChunk,
    updateActiveTrackScript,
  } = useAudio();

  const initialScript =
    lesson.audioScriptMarkdown || generateAudioScriptOffline(plan.subjectName, lesson);

  const [scriptText, setScriptText] = useState(initialScript);
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [genModeBadge, setGenModeBadge] = useState<'gemini' | 'offline' | null>(null);

  useEffect(() => {
    setScriptText(
      lesson.audioScriptMarkdown || generateAudioScriptOffline(plan.subjectName, lesson),
    );
    setGenModeBadge(null);
  }, [lesson.id, lesson.audioScriptMarkdown, plan.subjectName]);

  const isThisLessonActive = currentTrack?.lessonId === lesson.id;
  const chunks = parseAudioScriptToChunks(scriptText);

  const handleGenerateScript = async () => {
    setGenerating(true);
    try {
      const res = await generateAudioScript(plan.subjectName, lesson, geminiApiKey);
      setScriptText(res.script);
      setGenModeBadge(res.usedGemini ? 'gemini' : 'offline');
      onSaveScript(res.script);
      updateActiveTrackScript(lesson.id, res.script);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveManual = () => {
    onSaveScript(scriptText);
    updateActiveTrackScript(lesson.id, scriptText);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(scriptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePlay = () => {
    if (isThisLessonActive) {
      togglePlayPause();
    } else {
      onSaveScript(scriptText);
      playLessonWithScript(plan, lesson.id, scriptText);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header banner */}
      <div className="rounded-2xl bg-gradient-to-r from-violet-600/15 via-indigo-600/10 to-sky-500/15 border border-violet-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-bold text-sm">
            <Headphones className="w-5 h-5" />
            Kịch bản Podcast ôn bài (Markdown Audio Script)
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Tối ưu cấu trúc Mở đầu → Ý chính → Tổng kết để nghe nền mượt mà bằng giọng Tiếng Việt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateScript}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-white/10 hover:bg-violet-600 hover:text-white border border-slate-200 dark:border-white/15 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tạo kịch bản...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                {geminiApiKey ? 'Viết lại bằng Gemini AI' : 'Tạo lại kịch bản'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePlay}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-md shadow-violet-600/25 transition-all cursor-pointer"
          >
            {isThisLessonActive && isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" /> Tạm dừng
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Nghe bài này
              </>
            )}
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-white/10">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'preview'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Theo dõi & Highlight ({chunks.length} đoạn)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('edit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'edit'
                ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa Markdown
          </button>
        </div>

        <div className="flex items-center gap-2">
          {genModeBadge && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              {genModeBadge === 'gemini' ? '✦ Tạo bởi Gemini 2.5 Flash' : '⚡ Smart Formatter'}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Đã copy' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadMarkdownFile(`${plan.subjectName}-${lesson.title}`, scriptText)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Tải .md
          </button>
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'edit' ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 space-y-3 shadow-sm">
          <textarea
            rows={14}
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-violet-500 text-sm font-mono leading-relaxed"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Chỉnh sửa tự do văn phong, sau đó bấm Lưu để đồng bộ với trình phát Audio.
            </span>
            <button
              type="button"
              onClick={handleSaveManual}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              {savedToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {savedToast ? 'Đã lưu kịch bản!' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 space-y-2 shadow-sm">
          {chunks.map((ch) => {
            const active = isThisLessonActive && currentChunkIndex === ch.index;
            return (
              <button
                key={ch.index}
                type="button"
                onClick={() => {
                  if (isThisLessonActive) {
                    jumpToChunk(ch.index);
                  } else {
                    onSaveScript(scriptText);
                    playLessonWithScript(plan, lesson.id, scriptText);
                  }
                }}
                className={`w-full text-left px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600/15 border border-violet-500/40 text-violet-900 dark:text-violet-100 font-semibold'
                    : 'hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                } ${ch.isHeading ? 'text-base font-bold text-slate-900 dark:text-white mt-2' : 'text-sm leading-relaxed'}`}
              >
                {ch.isHeading && (
                  <span className="text-xs text-violet-500 font-bold mr-2">#</span>
                )}
                {ch.displayText}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
