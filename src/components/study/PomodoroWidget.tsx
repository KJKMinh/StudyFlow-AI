import React, { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, Coffee, BookOpen, Settings2, CheckCircle2 } from 'lucide-react';

interface PomodoroWidgetProps {
  defaultWorkMinutes: number;
  defaultBreakMinutes: number;
  completedCount: number;
  onCompleteWorkSession: (minutes: number) => void;
}

export default function PomodoroWidget({
  defaultWorkMinutes,
  defaultBreakMinutes,
  completedCount,
  onCompleteWorkSession,
}: PomodoroWidgetProps) {
  const [workMin, setWorkMin] = useState(defaultWorkMinutes);
  const [breakMin, setBreakMin] = useState(defaultBreakMinutes);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(defaultWorkMinutes * 60);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [justFinished, setJustFinished] = useState(false);

  const onCompleteRef = useRef(onCompleteWorkSession);
  onCompleteRef.current = onCompleteWorkSession;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === 'work') {
            onCompleteRef.current(workMin);
            setJustFinished(true);
            setTimeout(() => setJustFinished(false), 3500);
            setMode('break');
            return breakMin * 60;
          } else {
            setMode('work');
            return workMin * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, workMin, breakMin]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const switchMode = (nextMode: 'work' | 'break') => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft((nextMode === 'work' ? workMin : breakMin) * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft((mode === 'work' ? workMin : breakMin) * 60);
  };

  const applyCustomDurations = (nextWork: number, nextBreak: number) => {
    setWorkMin(nextWork);
    setBreakMin(nextBreak);
    if (!running) {
      setSecondsLeft((mode === 'work' ? nextWork : nextBreak) * 60);
    }
  };

  return (
    <div className="relative">
      {/* Compact bar pill */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/10">
        <div
          className={`flex items-center gap-1.5 text-xs font-bold font-mono ${
            mode === 'work' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {mode === 'work' ? <Timer className="w-3.5 h-3.5" /> : <Coffee className="w-3.5 h-3.5" />}
          <span>
            {mins}:{secs}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          title={running ? 'Tạm dừng' : 'Bắt đầu Pomodoro'}
          className="p-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors cursor-pointer"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          title="Đặt lại"
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          title="Tùy chỉnh Pomodoro"
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
        >
          <Settings2 className="w-3.5 h-3.5" />
        </button>

        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pl-1 border-l border-slate-300 dark:border-white/15">
          🍅 {completedCount}
        </span>
      </div>

      {/* Just-finished toast */}
      {justFinished && (
        <div className="absolute right-0 top-full mt-2 z-40 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4" /> Hoàn thành 1 phiên Pomodoro! Đã lưu tiến độ.
        </div>
      )}

      {/* Expanded dropdown settings */}
      {expanded && (
        <div className="absolute right-0 top-full mt-2 z-40 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 shadow-xl p-4 space-y-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => switchMode('work')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'work'
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Học ({workMin}p)
            </button>
            <button
              type="button"
              onClick={() => switchMode('break')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'break'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /> Nghỉ ({breakMin}p)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Học (phút)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={workMin}
                onChange={(e) => applyCustomDurations(Math.max(1, Number(e.target.value) || 25), breakMin)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Nghỉ (phút)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={breakMin}
                onChange={(e) => applyCustomDurations(workMin, Math.max(1, Number(e.target.value) || 5))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/15 text-xs font-semibold"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onCompleteWorkSession(workMin);
              setJustFinished(true);
              setTimeout(() => setJustFinished(false), 3000);
              setExpanded(false);
            }}
            className="w-full py-1.5 rounded-lg bg-violet-600/15 hover:bg-violet-600/25 text-violet-600 dark:text-violet-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            + Ghi nhận xong 1 phiên ngay
          </button>
        </div>
      )}
    </div>
  );
}
