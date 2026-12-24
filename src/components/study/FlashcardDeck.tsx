import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, RotateCw, Lightbulb, Calendar } from 'lucide-react';
import type { Flashcard, CardRating } from '../../types/study';

interface FlashcardDeckProps {
  cards: Flashcard[];
  onRate: (cardId: string, rating: CardRating) => void;
}

const RATINGS: Array<{
  id: CardRating;
  label: string;
  sub: string;
  cls: string;
}> = [
  {
    id: 'again',
    label: 'Quên',
    sub: 'Ôn lại +1 ngày',
    cls: 'bg-rose-500/15 hover:bg-rose-500 text-rose-600 dark:text-rose-300 hover:text-white border-rose-500/30',
  },
  {
    id: 'hard',
    label: 'Khó',
    sub: 'Ôn lại +1 ngày',
    cls: 'bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-300 hover:text-white border-amber-500/30',
  },
  {
    id: 'good',
    label: 'Tốt',
    sub: 'Ôn lại +3 ngày',
    cls: 'bg-sky-500/15 hover:bg-sky-500 text-sky-600 dark:text-sky-300 hover:text-white border-sky-500/30',
  },
  {
    id: 'easy',
    label: 'Dễ',
    sub: 'Ôn lại +7 ngày',
    cls: 'bg-emerald-500/15 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-300 hover:text-white border-emerald-500/30',
  },
];

export default function FlashcardDeck({ cards, onRate }: FlashcardDeckProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Bài học này chưa có thẻ Flashcard nào.
      </div>
    );
  }

  const safeIndex = Math.min(index, cards.length - 1);
  const card = cards[safeIndex];
  const avgMastery = Math.round(
    cards.reduce((sum, c) => sum + c.mastery, 0) / cards.length,
  );

  const goTo = (next: number) => {
    setFlipped(false);
    setIndex((next + cards.length) % cards.length);
  };

  const handleRate = (rating: CardRating) => {
    onRate(card.id, rating);
    setTimeout(() => {
      if (safeIndex < cards.length - 1) {
        goTo(safeIndex + 1);
      } else {
        setFlipped(false);
      }
    }, 180);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Deck progress header */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Thẻ <span className="text-slate-900 dark:text-white">{safeIndex + 1}</span> / {cards.length}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Độ thành thạo bộ thẻ: <strong className="text-violet-600 dark:text-violet-400">{avgMastery}%</strong>
          </span>
          <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${avgMastery}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div className="perspective-1000">
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          onClick={() => setFlipped((f) => !f)}
          className="relative w-full min-h-[290px] preserve-3d cursor-pointer select-none"
        >
          {/* Front Face */}
          <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-white/15 shadow-xl p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                Mặt trước • Câu hỏi
              </span>
              <span className="text-xs text-slate-400">Thành thạo: {card.mastery}%</span>
            </div>

            <div className="text-center my-6">
              <h3 className="text-xl sm:text-2xl font-bold leading-snug text-slate-900 dark:text-white">
                {card.front}
              </h3>
              {card.hint && (
                <p className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full mt-4">
                  <Lightbulb className="w-3.5 h-3.5" /> Gợi ý: {card.hint}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <RotateCw className="w-3.5 h-3.5" /> Nhấn vào thẻ để lật xem đáp án
            </div>
          </div>

          {/* Back Face */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-violet-950 via-indigo-950 to-slate-900 border-2 border-violet-500/40 shadow-xl p-8 flex flex-col justify-between text-white">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                Mặt sau • Đáp án
              </span>
              {card.nextReviewDate && (
                <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
                  <Calendar className="w-3 h-3" /> Lịch ôn: {card.nextReviewDate}
                </span>
              )}
            </div>

            <div className="my-4 text-center overflow-y-auto max-h-[160px]">
              <p className="text-base sm:text-lg font-medium leading-relaxed text-slate-100">
                {card.back}
              </p>
            </div>

            <div className="text-center text-xs text-white/50">
              Hãy tự đánh giá mức độ nhớ của bạn bên dưới
            </div>
          </div>
        </motion.div>
      </div>

      {/* 4 Self-rating buttons */}
      <div className="space-y-2">
        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          {flipped ? 'Bạn nhớ thẻ này ở mức nào?' : 'Lật thẻ trước rồi tự đánh giá để cập nhật lịch ôn tập'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {RATINGS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleRate(r.id)}
              className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer ${r.cls}`}
            >
              <div className="text-sm font-bold">{r.label}</div>
              <div className="text-[10px] opacity-80">{r.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => goTo(safeIndex - 1)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Thẻ trước
        </button>

        <div className="flex items-center gap-1.5">
          {cards.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === safeIndex
                  ? 'w-6 bg-violet-500'
                  : c.mastery >= 60
                    ? 'w-2 bg-emerald-500'
                    : 'w-2 bg-slate-300 dark:bg-white/20'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(safeIndex + 1)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
        >
          Thẻ sau <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
