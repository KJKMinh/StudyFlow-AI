import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Volume2,
  CloudRain,
  FileText,
  X,
  Headphones,
  Download,
  SlidersHorizontal,
} from 'lucide-react';
import { useAudio, GOOGLE_VI_VOICE_ID, type AmbientMode } from '../contexts/AudioContext';
import { downloadMarkdownFile } from '../lib/audioScript';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const AMBIENT_OPTIONS: Array<{ id: AmbientMode; label: string }> = [
  { id: 'off', label: 'Tắt nền' },
  { id: 'rain', label: '🌧️ Tiếng mưa' },
  { id: 'brown', label: '🌊 Brown Noise' },
  { id: 'white', label: '🌫️ White Noise' },
];

export default function AudioPlayerBar() {
  const {
    currentTrack,
    playlist,
    playlistIndex,
    chunks,
    currentChunkIndex,
    isPlaying,
    rate,
    voices,
    selectedVoiceURI,
    ambientMode,
    ambientVolume,
    togglePlayPause,
    nextChunk,
    prevChunk,
    jumpToChunk,
    nextTrack,
    prevTrack,
    setRate,
    setSelectedVoiceURI,
    setAmbientMode,
    setAmbientVolume,
    closePlayer,
  } = useAudio();

  const [showScriptDrawer, setShowScriptDrawer] = useState(false);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const activeChunkRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (showScriptDrawer && activeChunkRef.current) {
      activeChunkRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentChunkIndex, showScriptDrawer]);

  if (!currentTrack) return null;

  const progressPct =
    chunks.length > 0 ? Math.round(((currentChunkIndex + 1) / chunks.length) * 100) : 0;

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(rate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setRate(next);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-[88px] sm:right-6 z-50 pointer-events-none flex flex-col items-end">
      {/* Expandable Live-Highlighted Script Drawer */}
      <AnimatePresence>
        {showScriptDrawer && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto w-full max-w-2xl mb-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[55vh]"
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-white/[0.03]">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-violet-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    Kịch bản đang đọc: {currentTrack.lessonTitle}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Đoạn {currentChunkIndex + 1}/{chunks.length} • Nhấn vào bất kỳ câu nào để nhảy tới
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadMarkdownFile(
                      `${currentTrack.planName}-${currentTrack.lessonTitle}`,
                      currentTrack.scriptMarkdown,
                    )
                  }
                  title="Tải kịch bản .md"
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowScriptDrawer(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2">
              {chunks.map((ch) => {
                const isActive = ch.index === currentChunkIndex;
                return (
                  <button
                    key={ch.index}
                    ref={isActive ? activeChunkRef : null}
                    type="button"
                    onClick={() => jumpToChunk(ch.index)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                      isActive
                        ? 'bg-violet-600/15 border border-violet-500/40 text-violet-900 dark:text-violet-100 font-semibold shadow-sm'
                        : 'hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400'
                    } ${ch.isHeading ? 'text-sm font-bold text-slate-900 dark:text-white' : 'text-xs sm:text-sm leading-relaxed'}`}
                  >
                    {ch.isHeading && (
                      <span className="text-[10px] uppercase tracking-wider text-violet-500 mr-2">
                        §
                      </span>
                    )}
                    {ch.displayText}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Voice & Ambient Settings Popover */}
      <AnimatePresence>
        {showAudioSettings && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="pointer-events-auto w-full max-w-sm mb-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 shadow-2xl p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Giọng đọc & Âm thanh nền
              </span>
              <button
                type="button"
                onClick={() => setShowAudioSettings(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Voice selector */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Giọng đọc (Hybrid TTS)
              </label>
              <select
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-violet-500"
              >
                <option value={GOOGLE_VI_VOICE_ID}>
                  🇻🇳 Giọng Tiếng Việt Online (Google TTS - Miễn phí)
                </option>
                {voices.length > 0 && (
                  <optgroup label="Giọng máy (Web Speech API - Fallback)">
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.lang.toLowerCase().startsWith('vi') ? '🇻🇳 ' : ''}
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {/* Ambient Sound selector */}
            <div>
              <label className="block text-xs font-semibold mb-1.5 flex items-center gap-1.5">
                <CloudRain className="w-3.5 h-3.5 text-sky-500" />
                Âm thanh nền tập trung (Web Audio)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {AMBIENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAmbientMode(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      ambientMode === opt.id
                        ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300'
                        : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {ambientMode !== 'off' && (
                <div className="mt-3 flex items-center gap-2.5">
                  <Volume2 className="w-4 h-4 text-sky-500 shrink-0" />
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={ambientVolume}
                    onChange={(e) => setAmbientVolume(Number(e.target.value))}
                    className="flex-1 accent-sky-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-slate-500 w-8 text-right">
                    {Math.round(ambientVolume * 100)}%
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Floating Mini-Player Bar */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto w-full rounded-2xl bg-slate-900/95 dark:bg-[#130d26]/95 text-white backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden"
      >
        {/* Top slim progress bar */}
        <div className="h-1 w-full bg-white/10">
          <div
            className={`h-full bg-gradient-to-r ${currentTrack.planColor} transition-all duration-300`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          {/* Track info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${currentTrack.planColor} flex items-center justify-center shrink-0 shadow-md`}
            >
              <Headphones className={`w-5 h-5 text-white ${isPlaying ? 'animate-pulse' : ''}`} />
            </div>
            <div className="min-w-0">
              <Link
                to={`/plan/${currentTrack.planId}/lesson/${currentTrack.lessonId}`}
                className="text-xs sm:text-sm font-bold text-white hover:text-violet-300 truncate block transition-colors"
              >
                Bài {currentTrack.lessonOrder}: {currentTrack.lessonTitle}
              </Link>
              <div className="flex items-center gap-2 text-[11px] text-white/60 truncate">
                <span className="truncate">{currentTrack.planName}</span>
                <span>•</span>
                <span>
                  Bài {playlistIndex + 1}/{playlist.length}
                </span>
                <span>•</span>
                <span>
                  Đoạn {currentChunkIndex + 1}/{chunks.length}
                </span>
              </div>
            </div>
          </div>

          {/* Center playback controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={prevTrack}
              disabled={playlistIndex === 0}
              title="Bài học trước"
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={prevChunk}
              title="Đoạn trước"
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              title={isPlaying ? 'Tạm dừng' : 'Tiếp tục nghe'}
              className="w-9 h-9 rounded-full bg-white text-slate-950 hover:bg-violet-200 flex items-center justify-center transition-colors shadow-md cursor-pointer mx-0.5"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={nextChunk}
              title="Đoạn tiếp theo"
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextTrack}
              disabled={playlistIndex >= playlist.length - 1}
              title="Bài học tiếp theo"
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Right tools */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Speed toggle */}
            <button
              type="button"
              onClick={cycleSpeed}
              title="Đổi tốc độ đọc"
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold font-mono text-violet-200 transition-colors cursor-pointer"
            >
              {rate}x
            </button>

            {/* Ambient quick toggle */}
            <button
              type="button"
              onClick={() => setAmbientMode(ambientMode === 'off' ? 'rain' : 'off')}
              title={ambientMode === 'off' ? 'Bật tiếng mưa nền' : 'Tắt âm thanh nền'}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                ambientMode !== 'off'
                  ? 'bg-sky-500/25 text-sky-300 border border-sky-400/40'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <CloudRain className="w-4 h-4" />
            </button>

            {/* Voice & Ambient Settings */}
            <button
              type="button"
              onClick={() => {
                setShowAudioSettings((s) => !s);
                setShowScriptDrawer(false);
              }}
              title="Chọn giọng đọc & âm lượng nền"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                showAudioSettings
                  ? 'bg-violet-500/30 text-violet-200'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Script Drawer toggle */}
            <button
              type="button"
              onClick={() => {
                setShowScriptDrawer((s) => !s);
                setShowAudioSettings(false);
              }}
              title="Xem kịch bản Markdown đang đọc"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                showScriptDrawer
                  ? 'bg-violet-500/30 text-violet-200'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <FileText className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={closePlayer}
              title="Đóng trình phát"
              className="p-2 rounded-lg text-white/50 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
