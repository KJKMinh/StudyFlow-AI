import React, { useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Sun,
  Moon,
  RotateCcw,
  ShieldAlert,
  Timer,
  Sparkles,
} from 'lucide-react';
import { useStudy } from '../contexts/StudyContext';
import { useTheme } from '../contexts/ThemeContext';

export default function Settings() {
  const { settings, updateSettings, resetDemoData } = useStudy();
  const { theme, toggleTheme } = useTheme();

  const [apiKeyInput, setApiKeyInput] = useState(settings.geminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ geminiApiKey: apiKeyInput.trim() });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetDemo = () => {
    if (window.confirm('Khôi phục dữ liệu demo mặc định? (Các kế hoạch tự tạo sẽ bị xóa, API Key vẫn được giữ nguyên)')) {
      resetDemoData();
      setResetNotice(true);
      setTimeout(() => setResetNotice(false), 2500);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100 py-8 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cài đặt hệ thống</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Cấu hình Gemini API Key, thời lượng Pomodoro mặc định và giao diện ứng dụng.
          </p>
        </div>

        {/* Gemini API Key Card */}
        <form
          onSubmit={handleSaveKey}
          className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  Gemini API Key (Tùy chọn)
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      settings.geminiApiKey
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {settings.geminiApiKey ? 'Đã cấu hình' : 'Chế độ Offline'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dùng model <code className="font-mono text-violet-500">gemini-2.5-flash</code> để sinh lộ trình và chấm bài Feynman thông minh hơn.
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full pl-4 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 focus:outline-none focus:border-violet-500 text-sm font-mono"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              title={showKey ? 'Ẩn key' : 'Hiện key'}
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              API Key chỉ được lưu cục bộ trong <code>localStorage</code> trên trình duyệt của bạn và gửi trực tiếp tới Google Gemini API khi bạn tạo lộ trình hoặc chấm bài Feynman. Không dùng key chính thức trên máy tính công cộng.
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Lưu API Key
              </button>
              {settings.geminiApiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyInput('');
                    updateSettings({ geminiApiKey: '' });
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-rose-500/10 hover:text-rose-500 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Xóa key
                </button>
              )}
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> Đã lưu thành công!
              </span>
            )}
          </div>
        </form>

        {/* Pomodoro Defaults */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Đồng hồ Pomodoro mặc định</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Áp dụng cho widget Pomodoro trong Không gian học tập.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Phiên tập trung (phút)
              </label>
              <input
                type="number"
                min={5}
                max={90}
                value={settings.pomodoroWorkMinutes}
                onChange={(e) =>
                  updateSettings({ pomodoroWorkMinutes: Math.max(5, Math.min(90, Number(e.target.value) || 25)) })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Thời gian nghỉ ngắn (phút)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.pomodoroBreakMinutes}
                onChange={(e) =>
                  updateSettings({ pomodoroBreakMinutes: Math.max(1, Math.min(30, Number(e.target.value) || 5)) })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/15 text-sm font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Appearance & Demo Reset */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-sm font-bold">Giao diện hiển thị</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Hiện tại: {theme === 'dark' ? 'Chế độ tối (Dark)' : 'Chế độ sáng (Light)'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-violet-600 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Đổi sang {theme === 'dark' ? 'Sáng' : 'Tối'}
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold">Dữ liệu Demo</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {resetNotice ? 'Đã khôi phục thành công!' : 'Khôi phục lộ trình mẫu ban đầu'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="px-3.5 py-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
