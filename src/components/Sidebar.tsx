import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Plus,
  Settings,
  Sun,
  Moon,
  LogIn,
  LogOut,
  BookMarked,
  Sparkles,
  Headphones,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useStudy } from '../contexts/StudyContext';
import { useAudio } from '../contexts/AudioContext';
import AuthModal from './AuthModal';

function SidebarItem({
  icon: Icon,
  label,
  to,
  active,
  badge,
}: {
  icon: React.ElementType;
  label: string;
  to: string;
  active?: boolean;
  badge?: number;
}) {
  return (
    <Link
      to={to}
      title={label}
      className={`
        relative w-full flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl transition-all
        ${active
          ? 'bg-white/15 text-white shadow-sm'
          : 'text-white/50 hover:text-white hover:bg-white/10'
        }
      `}
    >
      <Icon className="w-4 h-4" />
      <span className="text-[9px] font-medium leading-tight text-center">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-amber-500 text-[9px] font-bold text-slate-950 flex items-center justify-center">
          {badge}
        </span>
      )}
    </Link>
  );
}

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { plans, settings } = useStudy();
  const { isPlaying } = useAudio();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const firstPlanId = plans[0]?.id;

  return (
    <>
      <aside className="w-[72px] bg-[#160c2e] flex flex-col items-center py-3 px-1.5 gap-1 border-r border-white/10 shrink-0 h-full overflow-y-auto">
        {/* Brand Logo */}
        <Link
          to="/"
          title="StudyFlow AI"
          className="w-10 h-10 bg-gradient-to-br from-violet-500 to-indigo-600 hover:from-violet-400 hover:to-indigo-500 rounded-xl flex items-center justify-center transition-all shadow-lg shadow-violet-900/40 mb-1 shrink-0"
        >
          <GraduationCap className="w-5 h-5 text-white" />
        </Link>

        {/* Primary CTA: Create Study Plan */}
        <button
          onClick={() => navigate('/create')}
          title="Tạo kế hoạch mới"
          className={`w-full flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl transition-all shrink-0 ${
            isActive('/create')
              ? 'bg-violet-500 text-white shadow-md shadow-violet-900/50'
              : 'bg-violet-600/90 hover:bg-violet-500 text-white'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span className="text-[9px] font-semibold">Tạo mới</span>
        </button>

        <div className="w-8 h-px bg-white/10 my-1 shrink-0" />

        {/* Navigation */}
        <SidebarItem
          icon={LayoutDashboard}
          label="Tổng quan"
          to="/"
          active={isActive('/')}
        />

        {firstPlanId && (
          <SidebarItem
            icon={BookMarked}
            label="Lộ trình"
            to={`/plan/${firstPlanId}`}
            active={location.pathname.startsWith('/plan/')}
            badge={plans.length}
          />
        )}

        <SidebarItem
          icon={Headphones}
          label={isPlaying ? 'Đang nghe' : 'Audio Hub'}
          to="/audio-hub"
          active={isActive('/audio-hub')}
        />

        <SidebarItem
          icon={Settings}
          label="Cài đặt"
          to="/settings"
          active={isActive('/settings')}
        />

        <div className="flex-1" />

        {/* Gemini status indicator dot */}
        <Link
          to="/settings"
          title={settings.geminiApiKey ? 'Gemini AI đã kết nối' : 'Đang dùng chế độ Offline Parser'}
          className="w-full flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-all shrink-0"
        >
          <div className="relative">
            <Sparkles className="w-4 h-4" />
            <span
              className={`absolute -top-0.5 -right-1 w-2 h-2 rounded-full ${
                settings.geminiApiKey ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </div>
          <span className="text-[8px] font-medium">
            {settings.geminiApiKey ? 'AI Live' : 'Offline'}
          </span>
        </Link>

        <div className="w-8 h-px bg-white/10 my-0.5 shrink-0" />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          className="w-full flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-all shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span className="text-[9px] font-medium">{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
        </button>

        {/* Auth */}
        {user ? (
          <div className="flex flex-col items-center gap-1 mt-1 w-full shrink-0">
            <img
              src={user.avatar || `https://picsum.photos/seed/${user.email}/100/100`}
              alt={user.name}
              className="w-7 h-7 rounded-full border-2 border-violet-400/60 object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="text-[8px] text-white/50 text-center truncate w-full px-1">
              {user.name}
            </span>
            <button
              onClick={logout}
              title="Đăng xuất"
              className="w-full flex flex-col items-center gap-0.5 py-1 px-1 rounded-xl text-white/45 hover:text-rose-400 hover:bg-rose-900/20 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="text-[8px]">Thoát</span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthModalOpen(true)}
            title="Đăng nhập"
            className="w-full flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-all mt-0.5 shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span className="text-[9px] font-medium">Đăng nhập</span>
          </button>
        )}
      </aside>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode="login"
      />
    </>
  );
}
