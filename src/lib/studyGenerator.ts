import { GoogleGenAI } from '@google/genai';
import type {
  StudyPlan,
  StudyLesson,
  Flashcard,
  RecallQuestion,
  FeynmanExercise,
  FeynmanFeedback,
  ReviewSession,
  GeneratePlanInput,
} from '../types/study';
import { SAMPLE_LECTURES } from '../data/sampleLectures';

// ── Date helpers ───────────────────────────────────────────────────

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toDateStr(dt);
}

export function daysBetween(fromStr: string, toStr: string): number {
  const [y1, m1, d1] = fromStr.split('-').map(Number);
  const [y2, m2, d2] = toStr.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t2 - t1) / 86400000);
}

let _seq = 1;
function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${_seq++}`;
}

const PLAN_COLORS = [
  'from-violet-600 to-indigo-600',
  'from-sky-600 to-cyan-600',
  'from-emerald-600 to-teal-600',
  'from-amber-600 to-orange-600',
  'from-rose-600 to-pink-600',
];

// ── Spaced Repetition schedule builder ─────────────────────────────

const SR_INTERVALS: Array<1 | 3 | 7 | 14> = [1, 3, 7, 14];

export function buildSpacedRepetitionSessions(
  planId: string,
  lessons: StudyLesson[],
  examDate: string,
): ReviewSession[] {
  const sessions: ReviewSession[] = [];
  for (const lesson of lessons) {
    for (const interval of SR_INTERVALS) {
      const scheduled = addDays(lesson.scheduledDate, interval);
      // Only include reviews on or before examDate + 2 days
      if (daysBetween(scheduled, examDate) >= -2) {
        sessions.push({
          id: uid('rev'),
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          planId,
          intervalDay: interval,
          scheduledDate: scheduled,
          completed: false,
        });
      }
    }
  }
  return sessions.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

// ── Offline Markdown / Text Parser ─────────────────────────────────

interface ParsedSection {
  title: string;
  body: string;
  bullets: string[];
}

function parseRawContentIntoSections(raw: string, subjectName: string): ParsedSection[] {
  const cleaned = raw.replace(/\r\n/g, '\n').trim();
  if (!cleaned) {
    return [{ title: `Tổng quan ${subjectName}`, body: `Nội dung trọng tâm môn ${subjectName}.`, bullets: [] }];
  }

  const lines = cleaned.split('\n');
  const sections: ParsedSection[] = [];
  let currentTitle = '';
  let currentLines: string[] = [];

  const flush = () => {
    const body = currentLines.join('\n').trim();
    if (!body && !currentTitle) return;
    const bullets = currentLines
      .map((l) => l.trim())
      .filter((l) => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l))
      .map((l) => l.replace(/^([-*•]|\d+\.)\s+/, '').trim());

    sections.push({
      title: currentTitle || `Phần ${sections.length + 1}: ${subjectName}`,
      body: body || currentTitle,
      bullets,
    });
  };

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      // Split on ## or # headings when we already have body content
      if (currentLines.some((l) => l.trim().length > 0)) {
        flush();
        currentLines = [];
      }
      const headingText = headingMatch[2].trim();
      if (headingMatch[1].length === 1) {
        currentTitle = headingText;
      } else {
        currentTitle = headingText;
      }
    } else {
      currentLines.push(line);
    }
  }
  flush();

  // If user pasted plain paragraphs without headings, split by double newline
  if (sections.length === 1 && sections[0].body.length > 450) {
    const paragraphs = sections[0].body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 30);

    if (paragraphs.length >= 2) {
      return paragraphs.map((p, idx) => {
        const firstSentence = p.split(/[.!?:\n]/)[0].trim();
        const title =
          firstSentence.length > 8 && firstSentence.length <= 75
            ? firstSentence
            : `${subjectName} — Phần ${idx + 1}`;
        const bullets = p
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => /^[-*•]\s+/.test(l))
          .map((l) => l.replace(/^[-*•]\s+/, '').trim());
        return { title, body: p, bullets };
      });
    }
  }

  return sections.slice(0, 16);
}

const VI_STOPWORDS = new Set([
  'của', 'và', 'là', 'các', 'cho', 'trong', 'với', 'được', 'một', 'những',
  'này', 'khi', 'như', 'từ', 'để', 'có', 'không', 'về', 'theo', 'hay',
  'hoặc', 'tại', 'trên', 'dưới', 'giữa', 'sau', 'trước', 'nhưng', 'vì',
  'nên', 'thì', 'mà', 'cũng', 'rất', 'nhiều', 'gồm', 'bằng', 'qua', 'lại',
  'đến', 'người', 'làm', 'sự', 'tính', 'cách', 'việc', 'hơn', 'nhất',
]);

function extractKeywords(title: string, body: string): string[] {
  const candidates = new Set<string>();

  // 1. Terms before colon on bullet lines (e.g., "Nguyên tắc toàn diện: ...")
  const colonMatches = body.matchAll(/(?:^|\n)\s*[-*•]?\s*([^:\n]{3,42}):/g);
  for (const m of colonMatches) {
    const term = m[1].replace(/\*\*/g, '').trim();
    if (term.length >= 3 && term.split(/\s+/).length <= 6) {
      candidates.add(term);
    }
  }

  // 2. Terms inside parentheses (e.g., "(Packet Switching)", "(TCP)")
  const parenMatches = body.matchAll(/\(([A-Za-zÀ-ỹ0-9\s/-]{2,32})\)/g);
  for (const m of parenMatches) {
    const term = m[1].trim();
    if (term.length >= 2 && !/^\d+$/.test(term)) {
      candidates.add(term);
    }
  }

  // 3. Capitalized acronyms or technical words (HTTP, TCP, OSI, CIDR, DHCP...)
  const acronymMatches = body.matchAll(/\b[A-Z]{2,8}(?:\/[A-Z0-9]{1,5})?\b/g);
  for (const m of acronymMatches) {
    candidates.add(m[0]);
  }

  // 4. Meaningful words from title
  const titleWords = title
    .replace(/^(Chương|Bài|Phần)\s*\d+[:.\s-]*/i, '')
    .split(/[,–—\-:/()]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4 && s.length <= 40);
  titleWords.forEach((w) => candidates.add(w));

  // 5. Fallback frequent content tokens
  if (candidates.size < 4) {
    const words = body
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !VI_STOPWORDS.has(w.toLowerCase()));
    const freq = new Map<string, number>();
    for (const w of words) {
      const key = w.toLowerCase();
      freq.set(key, (freq.get(key) ?? 0) + 1);
    }
    const top = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([w]) => w);
    top.forEach((w) => candidates.add(w));
  }

  return [...candidates].slice(0, 8);
}

function buildFlashcardsFromSection(section: ParsedSection, keywords: string[]): Flashcard[] {
  const cards: Flashcard[] = [];
  const sentences = section.body
    .replace(/[-*•]\s+/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);

  // Strategy A: Extract "Term: definition" pairs
  for (const bullet of section.bullets) {
    const idx = bullet.indexOf(':');
    if (idx > 2 && idx < 55) {
      const term = bullet.slice(0, idx).replace(/\*\*/g, '').trim();
      const def = bullet.slice(idx + 1).trim();
      if (def.length >= 12) {
        cards.push({
          id: uid('fc'),
          front: `${term} là gì / có vai trò gì?`,
          back: def,
          hint: `Thuộc phần: ${section.title}`,
          mastery: 0,
          reviewCount: 0,
        });
      }
    }
  }

  // Strategy B: Extract sentences containing "là"
  for (const sent of sentences) {
    if (cards.length >= 5) break;
    const laIdx = sent.indexOf(' là ');
    if (laIdx > 3 && laIdx < 60) {
      const subj = sent.slice(0, laIdx).trim();
      if (!cards.some((c) => c.front.toLowerCase().includes(subj.toLowerCase()))) {
        cards.push({
          id: uid('fc'),
          front: `Khái niệm: ${subj}?`,
          back: sent,
          hint: keywords[0] ? `Từ khóa liên quan: ${keywords[0]}` : undefined,
          mastery: 0,
          reviewCount: 0,
        });
      }
    }
  }

  // Strategy C: Ensure at least 3 cards
  if (cards.length < 3) {
    cards.push({
      id: uid('fc'),
      front: `Nội dung cốt lõi của "${section.title}" là gì?`,
      back: sentences.slice(0, 2).join(' ') || section.body.slice(0, 220),
      hint: keywords.slice(0, 3).join(', '),
      mastery: 0,
      reviewCount: 0,
    });
  }

  if (cards.length < 3 && keywords.length > 0) {
    cards.push({
      id: uid('fc'),
      front: `Các từ khóa quan trọng cần nhớ trong "${section.title}"?`,
      back: keywords.join(' • '),
      hint: 'Nhớ ít nhất 3 thuật ngữ chính',
      mastery: 0,
      reviewCount: 0,
    });
  }

  return cards.slice(0, 5);
}

function buildRecallQuestionsFromSection(
  section: ParsedSection,
  keywords: string[],
): RecallQuestion[] {
  const questions: RecallQuestion[] = [];
  const sentences = section.body
    .replace(/[-*•]\s+/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  questions.push({
    id: uid('rq'),
    question: `Hãy trình bày lại những ý chính quan trọng nhất của phần "${section.title}" mà không nhìn tài liệu.`,
    expectedAnswer: sentences.slice(0, 3).join(' ') || section.body.slice(0, 320),
    keyPoints:
      section.bullets.length > 0
        ? section.bullets.slice(0, 4)
        : sentences.slice(0, 3),
    status: 'unanswered',
  });

  if (section.bullets.length >= 2) {
    questions.push({
      id: uid('rq'),
      question: `Phân tích ý nghĩa hoặc cơ chế hoạt động của các điểm sau trong "${section.title}": ${keywords.slice(0, 3).join(', ')}.`,
      expectedAnswer: section.bullets.slice(0, 3).join('\n• '),
      keyPoints: keywords.slice(0, 5),
      status: 'unanswered',
    });
  } else if (sentences.length >= 2) {
    questions.push({
      id: uid('rq'),
      question: `Những khái niệm/thuật ngữ nào liên quan mật thiết đến "${section.title}" và chúng kết nối với nhau ra sao?`,
      expectedAnswer: sentences.slice(1, 4).join(' '),
      keyPoints: keywords.slice(0, 4),
      status: 'unanswered',
    });
  }

  return questions;
}

function buildFeynmanExercise(section: ParsedSection, keywords: string[]): FeynmanExercise {
  const sentences = section.body
    .replace(/[-*•]\s+/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);

  return {
    concept: section.title,
    prompt: `Hãy tưởng tượng bạn đang giảng lại chủ đề "${section.title}" cho một học sinh cấp 2 chưa từng học môn này. Dùng ngôn ngữ đời thường, ví dụ dễ hiểu và cố gắng đề cập đủ các ý cốt lõi.`,
    targetKeywords: keywords.slice(0, 6),
    modelExplanation: sentences.slice(0, 3).join(' ') || section.body.slice(0, 300),
  };
}

function distributeScheduleDates(
  lessonCount: number,
  weeks: number,
  sessionsPerWeek: number,
  startDate: string,
): Array<{ week: number; dayOfWeek: number; scheduledDate: string }> {
  // Spread sessions evenly within each 7-day week
  const dayOffsetsPerWeek: number[] = [];
  const step = 7 / Math.max(1, sessionsPerWeek);
  for (let s = 0; s < sessionsPerWeek; s++) {
    dayOffsetsPerWeek.push(Math.min(6, Math.floor(s * step)));
  }

  const slots: Array<{ week: number; dayOfWeek: number; scheduledDate: string }> = [];
  const totalSlots = Math.max(lessonCount, weeks * sessionsPerWeek);
  for (let i = 0; i < totalSlots; i++) {
    const w = Math.floor(i / sessionsPerWeek);
    const s = i % sessionsPerWeek;
    const dayOffset = w * 7 + dayOffsetsPerWeek[s];
    const dateStr = addDays(startDate, dayOffset);
    const dt = new Date(dateStr + 'T00:00:00');
    const jsDay = dt.getDay(); // 0=Sun..6=Sat
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;
    slots.push({ week: w + 1, dayOfWeek, scheduledDate: dateStr });
  }

  if (lessonCount <= slots.length) {
    // Spread lessons nicely across the configured weeks
    const stride = slots.length / lessonCount;
    return Array.from({ length: lessonCount }, (_, i) => slots[Math.min(slots.length - 1, Math.floor(i * stride))]);
  }
  return slots.slice(0, lessonCount);
}

export function generatePlanOffline(input: GeneratePlanInput, startDateOverride?: string): StudyPlan {
  const planId = uid('plan');
  const startDate = startDateOverride ?? toDateStr(new Date());
  const examDate = addDays(startDate, input.weeks * 7);

  const sections = parseRawContentIntoSections(input.rawContent, input.subjectName);
  const scheduleSlots = distributeScheduleDates(
    sections.length,
    input.weeks,
    input.sessionsPerWeek,
    startDate,
  );

  const sampleMeta = SAMPLE_LECTURES.find((s) => s.id === input.sampleId);
  const color =
    sampleMeta?.color ??
    PLAN_COLORS[Math.floor(Math.random() * PLAN_COLORS.length)];

  const lessons: StudyLesson[] = sections.map((sec, idx) => {
    const slot = scheduleSlots[idx];
    const keywords = extractKeywords(sec.title, sec.body);
    const sentences = sec.body
      .replace(/[-*•]\s+/g, '')
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 15);

    const summary = sentences[0] || sec.body.slice(0, 160);
    const keyTakeaways =
      sec.bullets.length > 0
        ? sec.bullets.slice(0, 5)
        : sentences.slice(0, 4);

    return {
      id: uid('les'),
      order: idx + 1,
      week: slot.week,
      dayOfWeek: slot.dayOfWeek,
      scheduledDate: slot.scheduledDate,
      title: sec.title,
      summary,
      keyTakeaways,
      keywords,
      contentMarkdown: sec.body,
      estimatedMinutes: input.minutesPerSession,
      completed: false,
      pomodoroCount: 0,
      flashcards: buildFlashcardsFromSection(sec, keywords),
      recallQuestions: buildRecallQuestionsFromSection(sec, keywords),
      feynman: buildFeynmanExercise(sec, keywords),
    };
  });

  const reviewSessions = input.methods.includes('spaced_repetition')
    ? buildSpacedRepetitionSessions(planId, lessons, examDate)
    : [];

  return {
    id: planId,
    subjectName: input.subjectName.trim(),
    description:
      sampleMeta?.description ??
      `Lộ trình ${input.weeks} tuần (${lessons.length} bài học) tối ưu hóa bằng ${input.methods.length} phương pháp học chủ động.`,
    color,
    methods: input.methods,
    schedule: {
      weeks: input.weeks,
      sessionsPerWeek: input.sessionsPerWeek,
      minutesPerSession: input.minutesPerSession,
      startDate,
      examDate,
    },
    sourcePreview: input.rawContent.slice(0, 300),
    generatedBy: 'offline',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lessons,
    reviewSessions,
  };
}

// ── Gemini API Mode Generator ──────────────────────────────────────

interface GeminiLessonPayload {
  title: string;
  summary: string;
  keyTakeaways: string[];
  keywords: string[];
  contentMarkdown: string;
  flashcards: Array<{ front: string; back: string; hint?: string }>;
  recallQuestions: Array<{ question: string; expectedAnswer: string; keyPoints: string[] }>;
  feynman: {
    concept: string;
    prompt: string;
    targetKeywords: string[];
    modelExplanation: string;
  };
}

interface GeminiPlanPayload {
  description?: string;
  lessons: GeminiLessonPayload[];
}

export interface GenerationResult {
  plan: StudyPlan;
  usedGemini: boolean;
  fallbackNotice?: string;
}

export async function generateStudyPlan(
  input: GeneratePlanInput,
  geminiApiKey?: string,
): Promise<GenerationResult> {
  const apiKey = geminiApiKey?.trim();
  if (!apiKey) {
    // Small natural delay for smooth UX steps
    await new Promise((r) => setTimeout(r, 450));
    return { plan: generatePlanOffline(input), usedGemini: false };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const targetLessonCount = Math.min(10, Math.max(3, Math.min(input.weeks * input.sessionsPerWeek, 8)));

    const prompt = `Bạn là chuyên gia sư phạm đại học Việt Nam. Hãy phân tích bài giảng dưới đây và tạo một kế hoạch học tập cá nhân hóa bằng TIẾNG VIỆT, trả về DUY NHẤT một JSON object hợp lệ (không bọc markdown).

Thông tin đầu vào:
- Môn học: ${input.subjectName}
- Số tuần ôn tập: ${input.weeks} tuần (${input.sessionsPerWeek} buổi/tuần, ${input.minutesPerSession} phút/buổi)
- Số bài học mong muốn: khoảng ${targetLessonCount} bài
- Phương pháp học đã chọn: ${input.methods.join(', ')}

Nội dung bài giảng:
"""
${input.rawContent.slice(0, 12000)}
"""

Yêu cầu cấu trúc JSON chính xác:
{
  "description": "Mô tả ngắn gọn lộ trình học (1-2 câu)",
  "lessons": [
    {
      "title": "Tên bài học ngắn gọn, rõ ràng",
      "summary": "Tóm tắt 1-2 câu ý chính",
      "keyTakeaways": ["Ý chính 1", "Ý chính 2", "Ý chính 3"],
      "keywords": ["Từ khóa 1", "Từ khóa 2", "Từ khóa 3", "Từ khóa 4"],
      "contentMarkdown": "Nội dung bài học đã hệ thống hóa gọn gàng bằng Markdown (dùng gạch đầu dòng, in đậm thuật ngữ)",
      "flashcards": [
        { "front": "Câu hỏi/khái niệm ngắn", "back": "Định nghĩa/đáp án súc tích", "hint": "Gợi ý ngắn" }
      ],
      "recallQuestions": [
        { "question": "Câu hỏi gợi nhớ chủ động", "expectedAnswer": "Đáp án chuẩn đầy đủ", "keyPoints": ["Ý cần có 1", "Ý cần có 2"] }
      ],
      "feynman": {
        "concept": "Khái niệm cốt lõi nhất của bài",
        "prompt": "Đề bài yêu cầu sinh viên tự giảng giải lại thật đơn giản",
        "targetKeywords": ["Từ khóa bắt buộc 1", "Từ khóa 2", "Từ khóa 3", "Từ khóa 4"],
        "modelExplanation": "Đoạn giải thích mẫu đơn giản dễ hiểu"
      }
    }
  ]
}
Mỗi bài học cần 3-4 flashcards và 2-3 recallQuestions.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Gemini không trả về dữ liệu.');

    const parsed = JSON.parse(text) as GeminiPlanPayload;
    if (!Array.isArray(parsed.lessons) || parsed.lessons.length === 0) {
      throw new Error('Cấu trúc JSON từ Gemini không có danh sách bài học.');
    }

    const planId = uid('plan');
    const startDate = toDateStr(new Date());
    const examDate = addDays(startDate, input.weeks * 7);
    const slots = distributeScheduleDates(
      parsed.lessons.length,
      input.weeks,
      input.sessionsPerWeek,
      startDate,
    );

    const sampleMeta = SAMPLE_LECTURES.find((s) => s.id === input.sampleId);
    const color =
      sampleMeta?.color ??
      PLAN_COLORS[Math.floor(Math.random() * PLAN_COLORS.length)];

    const lessons: StudyLesson[] = parsed.lessons.map((l, idx) => {
      const slot = slots[idx];
      const keywords = Array.isArray(l.keywords) && l.keywords.length > 0 ? l.keywords : ['Khái niệm chính'];
      return {
        id: uid('les'),
        order: idx + 1,
        week: slot.week,
        dayOfWeek: slot.dayOfWeek,
        scheduledDate: slot.scheduledDate,
        title: l.title || `Bài ${idx + 1}`,
        summary: l.summary || '',
        keyTakeaways: Array.isArray(l.keyTakeaways) ? l.keyTakeaways : [],
        keywords,
        contentMarkdown: l.contentMarkdown || l.summary || '',
        estimatedMinutes: input.minutesPerSession,
        completed: false,
        pomodoroCount: 0,
        flashcards: (l.flashcards ?? []).map((fc) => ({
          id: uid('fc'),
          front: fc.front,
          back: fc.back,
          hint: fc.hint,
          mastery: 0,
          reviewCount: 0,
        })),
        recallQuestions: (l.recallQuestions ?? []).map((rq) => ({
          id: uid('rq'),
          question: rq.question,
          expectedAnswer: rq.expectedAnswer,
          keyPoints: Array.isArray(rq.keyPoints) ? rq.keyPoints : [],
          status: 'unanswered',
        })),
        feynman: {
          concept: l.feynman?.concept || l.title,
          prompt:
            l.feynman?.prompt ||
            `Hãy giải thích "${l.title}" bằng ngôn ngữ thật đơn giản như đang giảng cho học sinh cấp 2.`,
          targetKeywords:
            Array.isArray(l.feynman?.targetKeywords) && l.feynman.targetKeywords.length > 0
              ? l.feynman.targetKeywords
              : keywords.slice(0, 5),
          modelExplanation: l.feynman?.modelExplanation || l.summary || '',
        },
      };
    });

    const reviewSessions = input.methods.includes('spaced_repetition')
      ? buildSpacedRepetitionSessions(planId, lessons, examDate)
      : [];

    const plan: StudyPlan = {
      id: planId,
      subjectName: input.subjectName.trim(),
      description:
        parsed.description ||
        `Lộ trình ${input.weeks} tuần được cá nhân hóa bởi Gemini 2.5 Flash.`,
      color,
      methods: input.methods,
      schedule: {
        weeks: input.weeks,
        sessionsPerWeek: input.sessionsPerWeek,
        minutesPerSession: input.minutesPerSession,
        startDate,
        examDate,
      },
      sourcePreview: input.rawContent.slice(0, 300),
      generatedBy: 'gemini',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lessons,
      reviewSessions,
    };

    return { plan, usedGemini: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API';
    return {
      plan: generatePlanOffline(input),
      usedGemini: false,
      fallbackNotice: `Không thể gọi Gemini API (${msg}). Hệ thống đã tự động dùng Smart Offline Parser để tạo lộ trình.`,
    };
  }
}

// ── Dual-Mode Feynman Evaluator ────────────────────────────────────

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export function evaluateFeynmanOffline(
  lesson: StudyLesson,
  userExplanation: string,
): FeynmanFeedback {
  const normUser = normalizeVi(userExplanation);
  const wordCount = userExplanation.trim().split(/\s+/).filter(Boolean).length;
  const targets =
    lesson.feynman.targetKeywords.length > 0
      ? lesson.feynman.targetKeywords
      : lesson.keywords;

  const covered: string[] = [];
  const missing: string[] = [];

  for (const kw of targets) {
    const normKw = normalizeVi(kw);
    const tokens = normKw.split(/\s+/).filter((t) => t.length >= 2);
    const directHit = normUser.includes(normKw);
    const partialHit =
      tokens.length >= 2 &&
      tokens.filter((t) => normUser.includes(t)).length >= Math.ceil(tokens.length * 0.6);

    if (directHit || partialHit) {
      covered.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const coverageRatio = targets.length > 0 ? covered.length / targets.length : 0.5;
  const lengthBonus = Math.min(20, Math.round((wordCount / 60) * 20));
  const rawScore = Math.round(coverageRatio * 80 + lengthBonus);
  const score = Math.max(10, Math.min(100, rawScore));

  const suggestions: string[] = [];
  if (missing.length > 0) {
    suggestions.push(`Bổ sung giải thích cho các ý/từ khóa còn thiếu: ${missing.slice(0, 4).join(', ')}.`);
  }
  if (wordCount < 35) {
    suggestions.push('Đoạn giải thích còn hơi ngắn. Hãy thử thêm 1 ví dụ thực tế gần gũi để minh họa.');
  }
  if (score >= 80) {
    suggestions.push('Bạn nắm ý cốt lõi rất tốt! Hãy thử rút gọn câu từ thêm nữa để người mới đọc hiểu ngay lập tức.');
  } else {
    suggestions.push('Đối chiếu lại với phần "Giải thích mẫu" bên dưới để lấp đầy lỗ hổng kiến thức.');
  }

  const summary =
    score >= 80
      ? 'Xuất sắc! Bạn đã bao phủ phần lớn khái niệm cốt lõi và diễn đạt mạch lạc.'
      : score >= 55
        ? 'Khá tốt! Bạn đã hiểu ý chính nhưng vẫn còn thiếu một vài khái niệm quan trọng.'
        : 'Cần củng cố thêm. Đoạn giải thích mới chạm một phần nhỏ kiến thức trọng tâm của bài.';

  return {
    score,
    summary,
    coveredKeywords: covered,
    missingKeywords: missing,
    suggestions,
    evaluatedBy: 'offline',
    evaluatedAt: Date.now(),
  };
}

export async function evaluateFeynman(
  lesson: StudyLesson,
  userExplanation: string,
  geminiApiKey?: string,
): Promise<FeynmanFeedback> {
  const apiKey = geminiApiKey?.trim();
  if (!apiKey) {
    await new Promise((r) => setTimeout(r, 350));
    return evaluateFeynmanOffline(lesson, userExplanation);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Bạn là trợ giảng chấm bài theo kỹ thuật Feynman bằng TIẾNG VIỆT.
Chủ đề: "${lesson.feynman.concept}"
Kiến thức chuẩn: """${lesson.contentMarkdown.slice(0, 2500)}"""
Từ khóa cốt lõi cần có: ${lesson.feynman.targetKeywords.join(', ')}

Bài giải thích của sinh viên:
"""${userExplanation}"""

Hãy trả về DUY NHẤT 1 JSON object hợp lệ:
{
  "score": 0-100,
  "summary": "Nhận xét tổng quan ngắn gọn (1-2 câu)",
  "coveredKeywords": ["Ý/từ khóa sinh viên đã giải thích đúng"],
  "missingKeywords": ["Lỗ hổng kiến thức / ý còn thiếu hoặc hiểu chưa chính xác"],
  "suggestions": ["Gợi ý cải thiện cụ thể 1", "Gợi ý 2"]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Empty response');
    const data = JSON.parse(text);

    return {
      score: Math.max(0, Math.min(100, Number(data.score) || 60)),
      summary: String(data.summary || 'Đã hoàn thành đánh giá bằng Gemini.'),
      coveredKeywords: Array.isArray(data.coveredKeywords) ? data.coveredKeywords : [],
      missingKeywords: Array.isArray(data.missingKeywords) ? data.missingKeywords : [],
      suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      evaluatedBy: 'gemini',
      evaluatedAt: Date.now(),
    };
  } catch {
    return evaluateFeynmanOffline(lesson, userExplanation);
  }
}

// ── Initial Seed Demo Plan (for immediate first-time experience) ───

export function buildSeedDemoPlan(): StudyPlan {
  const sample = SAMPLE_LECTURES[1]; // Mạng máy tính cơ bản
  const threeDaysAgo = addDays(toDateStr(new Date()), -3);
  const plan = generatePlanOffline(
    {
      subjectName: sample.subjectName,
      rawContent: sample.rawMarkdown,
      weeks: 3,
      sessionsPerWeek: 3,
      minutesPerSession: 60,
      methods: ['flashcard', 'pomodoro', 'active_recall', 'feynman', 'spaced_repetition'],
      sampleId: sample.id,
    },
    threeDaysAgo,
  );

  // Mark Lesson 1 as completed so progress bar & today's Spaced Repetition review show up immediately
  if (plan.lessons[0]) {
    plan.lessons[0].completed = true;
    plan.lessons[0].completedAt = Date.now() - 86400000 * 2;
    plan.lessons[0].pomodoroCount = 2;
    if (plan.lessons[0].flashcards[0]) {
      plan.lessons[0].flashcards[0].mastery = 80;
      plan.lessons[0].flashcards[0].lastRating = 'good';
      plan.lessons[0].flashcards[0].reviewCount = 2;
    }
  }

  // Ensure the Day-3 review of Lesson 1 lands exactly on today
  const today = toDateStr(new Date());
  const firstLessonDay3 = plan.reviewSessions.find(
    (r) => r.lessonId === plan.lessons[0]?.id && r.intervalDay === 3,
  );
  if (firstLessonDay3) {
    firstLessonDay3.scheduledDate = today;
  }

  return plan;
}
