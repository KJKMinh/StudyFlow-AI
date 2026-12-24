import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Headphones,
  Play,
  Pause,
  CloudRain,
  Volume2,
  Sparkles,
  FileText,
  Download,
  BookOpen,
  X,
  Plus,
} from 'lucide-react';
import { useStudy } from '../contexts/StudyContext';
import { useAudio, GOOGLE_VI_VOICE_ID, type AmbientMode } from '../contexts/AudioContext';
import { downloadMarkdownFile, generateAudioScriptOffline } from '../lib/audioScript';
import AudioScriptPanel from '../components/study/AudioScriptPanel';
import type { StudyPlan, StudyLesson } from '../types/study';

const AMBIENT_CHIPS: Array<{ id: AmbientMode; label: string }> = [
  { id: 'off', label: 'Tắt nền' },
  { id: 'rain', label: '🌧️ Tiếng mưa rơi' },
  { id: 'brown', label: '🌊 Brown Noise' },
  { id: 'white', label: '🌫️ White Noise' },
];

export default function AudioHub() {
  const { plans, settings, saveLessonAudioScript } = useStudy();
  const {
    isSupported,
    currentTrack,
    isPlaying,
    voices,
    selectedVoiceURI,
    ambientMode,
    ambientVolume,
    playPlan,
    togglePlayPause,
    setSelectedVoiceURI,
    setAmbientMode,
    setAmbientVolume,
  } = useAudio();

  const [inspectTarget, setInspectTarget] = useState<{
    plan: StudyPlan;
    lesson: StudyLesson;
  } | null>(null);

  const totalEpisodes = plans.reduce((acc, p) => acc + p.lessons.length, 0);

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100 pb-28">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Hero Podcast Header */}
        <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-800 to-slate-900 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-violet-400/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <Headphones className="w-3.5 h-3.5" />
                Audio Study Mode • Nghe bài giảng chạy nền miễn phí
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Thư viện Podcast Bài Giảng
              </h1>
              <p className="text-sm text-white/80 leading-relaxed">
                Biến toàn bộ đề cương thành chuỗi Podcast ôn bài Tiếng Việt. Bật nghe rồi chuyển sang trang khác hoặc làm việc khác — giọng đọc và tiếng mưa nền vẫn tiếp tục phát.
              </p>
              <div className="text-xs text-white/70 pt-1">
                {plans.length} môn học • {totalEpisodes} tập bài giảng sẵn sàng
              </div>
            </div>

            {/* Quick Voice + Ambient Control Card */}
            <div className="bg-black/25 backdrop-blur-md border border-white/15 rounded-2xl p-4 w-full lg:w-80 space-y-3 shrink-0">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 font-semibold mb-1">
                  Giọng đọc (Hybrid TTS)
                </label>
                <select
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none"
                >
                  <option value={GOOGLE_VI_VOICE_ID} className="text-slate-900">
                    🇻🇳 Giọng Tiếng Việt Online (Google TTS - Miễn phí)
                  </option>
                  {voices.length > 0 && (
                    <optgroup label="Giọng máy (Web Speech API)" className="text-slate-900">
                      {voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI} className="text-slate-900">
                          {v.lang.toLowerCase().startsWith('vi') ? '🇻🇳 ' : ''}
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 font-semibold mb-1.5 flex items-center gap-1">
                  <CloudRain className="w-3.5 h-3.5 text-sky-300" /> Âm thanh nền (Ambient)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {AMBIENT_CHIPS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAmbientMode(c.id)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        ambientMode === c.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/10 hover:bg-white/20 text-white/80'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                {ambientMode !== 'off' && (
                  <div className="flex items-center gap-2 mt-2.5">
                    <Volume2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={ambientVolume}
                      onChange={(e) => setAmbientVolume(Number(e.target.value))}
                      className="flex-1 accent-sky-400 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono w-8 text-right">
                      {Math.round(ambientVolume * 100)}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {!isSupported && (
          <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-sm text-rose-600 dark:text-rose-300">
            Trình duyệt hiện tại không hỗ trợ Web Speech API (`window.speechSynthesis`). Vui lòng dùng Chrome, Edge hoặc Safari mới nhất.
          </div>
        )}

        {/* Playlists by Study Plan */}
        {plans.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
            <BookOpen className="w-10 h-10 text-violet-500 mx-auto mb-3" />
            <h3 className="text-base font-bold mb-1">Chưa có bài giảng nào để phát</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              Hãy tạo một kế hoạch học tập trước để nghe toàn bộ môn học dưới dạng Podcast.
            </p>
            <Link
              to="/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Tạo kế hoạch ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {plans.map((plan) => {
              const isPlanPlaying = currentTrack?.planId === plan.id && isPlaying;

              return (
                <section
                  key={plan.id}
                  className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm"
                >
                  {/* Playlist Header */}
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${plan.color} flex items-center justify-center text-white shadow-lg shrink-0`}
                      >
                        <Headphones className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                          Playlist Môn học • {plan.lessons.length} tập
                        </div>
                        <h2 className="text-lg font-extrabold truncate">{plan.subjectName}</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {plan.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (currentTrack?.planId === plan.id) {
                          togglePlayPause();
                        } else {
                          playPlan(plan);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/25 transition-all shrink-0 cursor-pointer"
                    >
                      {isPlanPlaying ? (
                        <>
                          <Pause className="w-4 h-4 fill-current" /> Đang phát môn này
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" /> Phát toàn bộ môn
                        </>
                      )}
                    </button>
                  </div>

                  {/* Episode list */}
                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {plan.lessons.map((lesson) => {
                      const isCurrent = currentTrack?.lessonId === lesson.id;
                      const isLessonPlaying = isCurrent && isPlaying;
                      const scriptReady = Boolean(lesson.audioScriptMarkdown);

                      return (
                        <div
                          key={lesson.id}
                          className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isCurrent
                              ? 'bg-violet-500/10'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (isCurrent) {
                                  togglePlayPause();
                                } else {
                                  playPlan(plan, lesson.id);
                                }
                              }}
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                isLessonPlaying
                                  ? 'bg-violet-600 text-white shadow-md'
                                  : 'bg-slate-100 dark:bg-white/10 hover:bg-violet-600 hover:text-white text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {isLessonPlaying ? (
                                <Pause className="w-4 h-4 fill-current" />
                              ) : (
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              )}
                            </button>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm font-bold truncate ${
                                    isCurrent ? 'text-violet-600 dark:text-violet-300' : ''
                                  }`}
                                >
                                  Tập {lesson.order}: {lesson.title}
                                </span>
                                {scriptReady && (
                                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                                    <Sparkles className="w-2.5 h-2.5" /> Script đã lưu
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                Tuần {lesson.week} • {lesson.summary}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                            <button
                              type="button"
                              onClick={() => setInspectTarget({ plan, lesson })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-violet-600 hover:text-white hover:border-violet-600 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" /> Kịch bản .md
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadMarkdownFile(
                                  `${plan.subjectName}-${lesson.title}`,
                                  lesson.audioScriptMarkdown ||
                                    generateAudioScriptOffline(plan.subjectName, lesson),
                                )
                              }
                              title="Tải xuống kịch bản .md"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal to view/edit/AI-rewrite Markdown Audio Script */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/15 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                  {inspectTarget.plan.subjectName}
                </div>
                <h3 className="text-sm font-bold truncate">
                  Tập {inspectTarget.lesson.order}: {inspectTarget.lesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <AudioScriptPanel
                plan={inspectTarget.plan}
                lesson={inspectTarget.lesson}
                geminiApiKey={settings.geminiApiKey}
                onSaveScript={(md) =>
                  saveLessonAudioScript(inspectTarget.plan.id, inspectTarget.lesson.id, md)
                }
              />
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
