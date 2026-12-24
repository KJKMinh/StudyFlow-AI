import React, { useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  BookOpen,
  Layers,
  Brain,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Tag,
  Sparkles,
  Headphones,
  Pause,
} from 'lucide-react';
import { useStudy } from '../contexts/StudyContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAudio } from '../contexts/AudioContext';
import PomodoroWidget from '../components/study/PomodoroWidget';
import FlashcardDeck from '../components/study/FlashcardDeck';
import ActiveRecallPanel from '../components/study/ActiveRecallPanel';
import FeynmanPanel from '../components/study/FeynmanPanel';
import AudioScriptPanel from '../components/study/AudioScriptPanel';

type StudioTab = 'lesson' | 'audio' | 'flashcard' | 'active_recall' | 'feynman';

// Lightweight Markdown renderer (headings, bold, inline code, bullet lists, paragraphs)
function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 font-mono text-xs text-violet-700 dark:text-violet-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function SimpleMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return null;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-base font-bold text-slate-900 dark:text-white pt-2">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-lg font-bold text-slate-900 dark:text-white pt-3">
              {renderInlineBold(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={idx} className="text-xl font-extrabold text-slate-900 dark:text-white pt-2">
              {renderInlineBold(line.slice(2))}
            </h2>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />
              <span>{renderInlineBold(line.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export default function LessonStudio() {
  const { planId, lessonId } = useParams<{ planId: string; lessonId: string }>();
  const navigate = useNavigate();
  const {
    getPlanById,
    settings,
    toggleLessonComplete,
    rateFlashcard,
    updateRecallQuestion,
    saveFeynmanSubmission,
    recordPomodoro,
    saveLessonAudioScript,
  } = useStudy();
  const { theme, toggleTheme } = useTheme();
  const { currentTrack, isPlaying, playPlan, togglePlayPause } = useAudio();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<StudioTab>('lesson');

  const plan = planId ? getPlanById(planId) : undefined;
  const lessonIndex = plan ? plan.lessons.findIndex((l) => l.id === lessonId) : -1;
  const lesson = plan && lessonIndex >= 0 ? plan.lessons[lessonIndex] : undefined;

  const availableTabs = useMemo(() => {
    const tabs: Array<{ id: StudioTab; label: string; icon: React.ElementType; badge?: string }> = [
      { id: 'lesson', label: 'Bài học', icon: BookOpen },
      { id: 'audio', label: 'Kịch bản Audio', icon: Headphones },
    ];
    if (!plan || !lesson) return tabs;

    if (plan.methods.includes('flashcard')) {
      tabs.push({
        id: 'flashcard',
        label: 'Flashcard',
        icon: Layers,
        badge: String(lesson.flashcards.length),
      });
    }
    if (plan.methods.includes('active_recall')) {
      tabs.push({
        id: 'active_recall',
        label: 'Active Recall',
        icon: Brain,
        badge: String(lesson.recallQuestions.length),
      });
    }
    if (plan.methods.includes('feynman')) {
      tabs.push({
        id: 'feynman',
        label: 'Feynman',
        icon: MessageSquareText,
        badge: lesson.feynman.feedback ? `${lesson.feynman.feedback.score}đ` : undefined,
      });
    }
    return tabs;
  }, [plan, lesson]);

  if (!plan || !lesson) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100 p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Không tìm thấy bài học</h2>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-semibold cursor-pointer"
        >
          Về Dashboard
        </button>
      </div>
    );
  }

  const prevLesson = lessonIndex > 0 ? plan.lessons[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < plan.lessons.length - 1 ? plan.lessons[lessonIndex + 1] : null;
  const doneCount = plan.lessons.filter((l) => l.completed).length;
  const planPct = Math.round((doneCount / plan.lessons.length) * 100);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-[#0b0918] text-slate-900 dark:text-slate-100">
      {/* Left Lesson Navigation Sidebar */}
      {sidebarOpen && (
        <aside className="w-72 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-white/10 flex flex-col shrink-0">
          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
            <Link
              to={`/plan/${plan.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400"
            >
              <ChevronLeft className="w-4 h-4" /> Lộ trình
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Thu gọn danh sách"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
            <h2 className="font-bold text-sm truncate">{plan.subjectName}</h2>
            <div className="flex items-center gap-2.5 mt-2.5">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${plan.color} rounded-full transition-all`}
                  style={{ width: `${planPct}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                {planPct}%
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {plan.lessons.map((item) => {
              const isCurrent = item.id === lesson.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(`/plan/${plan.id}/lesson/${item.id}`);
                    setActiveTab('lesson');
                  }}
                  className={`w-full text-left p-3 rounded-xl flex items-start gap-2.5 transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300 border border-violet-500/30'
                      : 'hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold opacity-70">
                      Tuần {item.week} • Bài {item.order}
                    </div>
                    <div className="text-xs font-semibold line-clamp-2 mt-0.5">{item.title}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Main Studio Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="px-4 sm:px-6 py-3 bg-white dark:bg-slate-950/90 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Mở danh sách bài học"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                Tuần {lesson.week} • Bài {lesson.order}/{plan.lessons.length}
              </div>
              <h1 className="text-sm sm:text-base font-bold truncate">{lesson.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Quick Background Audio Play Button */}
            <button
              type="button"
              onClick={() => {
                if (currentTrack?.lessonId === lesson.id) {
                  togglePlayPause();
                } else {
                  playPlan(plan, lesson.id);
                }
              }}
              title="Nghe bài giảng chạy nền"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                currentTrack?.lessonId === lesson.id && isPlaying
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-violet-500/15 hover:text-violet-600 dark:hover:text-violet-300'
              }`}
            >
              {currentTrack?.lessonId === lesson.id && isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" /> Đang nghe
                </>
              ) : (
                <>
                  <Headphones className="w-3.5 h-3.5" /> Nghe nền
                </>
              )}
            </button>

            {/* Pomodoro Widget */}
            {plan.methods.includes('pomodoro') && (
              <PomodoroWidget
                defaultWorkMinutes={settings.pomodoroWorkMinutes}
                defaultBreakMinutes={settings.pomodoroBreakMinutes}
                completedCount={lesson.pomodoroCount}
                onCompleteWorkSession={(mins) => recordPomodoro(plan.id, lesson.id, mins)}
              />
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title="Đổi giao diện Sáng/Tối"
              className="p-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => toggleLessonComplete(plan.id, lesson.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                lesson.completed
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {lesson.completed ? 'Đã hoàn thành' : 'Đánh dấu xong'}
            </button>
          </div>
        </header>

        {/* Study Method Tabs */}
        <div className="px-4 sm:px-6 pt-3 bg-white dark:bg-slate-950/60 border-b border-slate-200 dark:border-white/10 flex items-center gap-1 overflow-x-auto shrink-0">
          {availableTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-violet-600 text-violet-600 dark:text-violet-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-violet-600/15 text-violet-600 dark:text-violet-300'
                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Workspace */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8">
          {/* TAB 1: LESSON MARKDOWN */}
          {activeTab === 'lesson' && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Summary box */}
              <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-4 h-4" /> Tóm tắt trọng tâm
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {lesson.summary}
                </p>
              </div>

              {/* Keywords */}
              {lesson.keywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                    <Tag className="w-3.5 h-3.5" /> Từ khóa:
                  </span>
                  {lesson.keywords.map((kw, i) => (
                    <span
                      key={i}
                      className="text-xs font-medium px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Key Takeaways */}
              {lesson.keyTakeaways.length > 0 && (
                <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-5 shadow-sm">
                  <h3 className="text-sm font-bold mb-3">Ý chính cần nắm vững</h3>
                  <ul className="space-y-2">
                    {lesson.keyTakeaways.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{renderInlineBold(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Full formatted lesson content */}
              <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-6 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  Nội dung chi tiết bài giảng
                </h3>
                <SimpleMarkdown content={lesson.contentMarkdown} />
              </div>
            </div>
          )}

          {/* TAB: AUDIO SCRIPT */}
          {activeTab === 'audio' && (
            <AudioScriptPanel
              key={lesson.id}
              plan={plan}
              lesson={lesson}
              geminiApiKey={settings.geminiApiKey}
              onSaveScript={(md) => saveLessonAudioScript(plan.id, lesson.id, md)}
            />
          )}

          {/* TAB 2: FLASHCARD */}
          {activeTab === 'flashcard' && (
            <FlashcardDeck
              key={lesson.id}
              cards={lesson.flashcards}
              onRate={(cardId, rating) => rateFlashcard(plan.id, lesson.id, cardId, rating)}
            />
          )}

          {/* TAB 3: ACTIVE RECALL */}
          {activeTab === 'active_recall' && (
            <ActiveRecallPanel
              key={lesson.id}
              questions={lesson.recallQuestions}
              onSaveAnswer={(qId, ans, status) =>
                updateRecallQuestion(plan.id, lesson.id, qId, ans, status)
              }
            />
          )}

          {/* TAB 4: FEYNMAN */}
          {activeTab === 'feynman' && (
            <FeynmanPanel
              key={lesson.id}
              lesson={lesson}
              geminiApiKey={settings.geminiApiKey}
              onSaveSubmission={(exp, fb) =>
                saveFeynmanSubmission(plan.id, lesson.id, exp, fb)
              }
            />
          )}
        </div>

        {/* Bottom Prev / Next Lesson Bar */}
        <footer className="px-4 sm:px-6 py-3 bg-white dark:bg-slate-950/90 border-t border-slate-200 dark:border-white/10 flex items-center justify-between shrink-0">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => {
                navigate(`/plan/${plan.id}/lesson/${prevLesson.id}`);
                setActiveTab('lesson');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Bài trước: {prevLesson.title.slice(0, 28)}
            </button>
          ) : (
            <div />
          )}

          {nextLesson ? (
            <button
              type="button"
              onClick={() => {
                navigate(`/plan/${plan.id}/lesson/${nextLesson.id}`);
                setActiveTab('lesson');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
            >
              Bài tiếp: {nextLesson.title.slice(0, 28)} <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              to={`/plan/${plan.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Hoàn tất & Về lộ trình <CheckCircle2 className="w-4 h-4" />
            </Link>
          )}
        </footer>
      </div>
    </div>
  );
}
