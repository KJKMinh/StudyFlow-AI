import { GoogleGenAI } from '@google/genai';
import type { StudyLesson } from '../types/study';

// ── Chunking for Web Speech API ────────────────────────────────────

export interface AudioChunk {
  index: number;
  section: string;
  displayText: string;
  speakText: string;
  isHeading?: boolean;
}

/**
 * Strip markdown symbols and noisy punctuation so TTS reads naturally in Vietnamese.
 */
export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[-*•]\s+/g, '')
    .replace(/[→➔➜]/g, ' dẫn đến ')
    .replace(/[–—]/g, ', ')
    .replace(/[()[\]{}]/g, ', ')
    .replace(/[*_~#|<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const MAX_TTS_CHARS = 160;

/**
 * Split a long text cleanly into <= 160-char segments by punctuation, then word boundaries,
 * so Google TTS never truncates words.
 */
function splitIntoSafeSegments(text: string, maxLen = MAX_TTS_CHARS): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (cleanTextForSpeech(trimmed).length <= maxLen) return [trimmed];

  // First split by sentence punctuation (. ! ? …)
  const sentences = trimmed
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const rawPieces: string[] = [];
  for (const sent of sentences) {
    if (cleanTextForSpeech(sent).length <= maxLen) {
      rawPieces.push(sent);
    } else {
      // Split long sentences further by clause punctuation (, ; :)
      const clauses = sent
        .split(/(?<=[,;:])\s+/)
        .map((c) => c.trim())
        .filter(Boolean);
      for (const clause of clauses) {
        if (cleanTextForSpeech(clause).length <= maxLen) {
          rawPieces.push(clause);
        } else {
          // Hard split by word boundary
          const words = clause.split(/\s+/);
          let buf = '';
          for (const w of words) {
            const candidate = buf ? `${buf} ${w}` : w;
            if (buf && cleanTextForSpeech(candidate).length > maxLen) {
              rawPieces.push(buf);
              buf = w;
            } else {
              buf = candidate;
            }
          }
          if (buf) rawPieces.push(buf);
        }
      }
    }
  }

  // Merge adjacent short pieces if combined clean length <= maxLen
  const merged: string[] = [];
  let acc = '';
  for (const piece of rawPieces) {
    const candidate = acc ? `${acc} ${piece}` : piece;
    if (acc && cleanTextForSpeech(candidate).length > maxLen) {
      merged.push(acc);
      acc = piece;
    } else {
      acc = candidate;
    }
  }
  if (acc) merged.push(acc);

  return merged;
}

/**
 * Split a Markdown Audio Script into short TTS-safe chunks (<= 160 chars each)
 * for Google TTS & Web Speech API, preserving section labels for real-time highlighting.
 */
export function parseAudioScriptToChunks(scriptMarkdown: string): AudioChunk[] {
  const lines = scriptMarkdown.replace(/\r\n/g, '\n').split('\n');
  const chunks: AudioChunk[] = [];
  let currentSection = 'Mở đầu';

  const pushSpokenText = (raw: string, isHeading = false) => {
    const display = raw.replace(/^[-*•]\s+/, '').trim();
    if (!display) return;

    const segments = splitIntoSafeSegments(display, MAX_TTS_CHARS);
    for (const seg of segments) {
      const clean = cleanTextForSpeech(seg);
      if (!clean || clean.length < 2) continue;
      chunks.push({
        index: chunks.length,
        section: currentSection,
        displayText: seg,
        speakText: clean.slice(0, MAX_TTS_CHARS),
        isHeading,
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---' || line === '***') continue;

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const title = headingMatch[2].trim();
      currentSection = title;
      pushSpokenText(title, true);
    } else {
      pushSpokenText(line, false);
    }
  }

  return chunks;
}

// ── Offline Smart Markdown Podcast Script Formatter ────────────────

export function generateAudioScriptOffline(
  subjectName: string,
  lesson: StudyLesson,
): string {
  const cleanedParagraphs = lesson.contentMarkdown
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'))
    .map((l) => {
      const stripped = l.replace(/^[-*•]\s+/, '').trim();
      return stripped.endsWith('.') || stripped.endsWith('?') || stripped.endsWith('!')
        ? stripped
        : `${stripped}.`;
    });

  const mainBody =
    cleanedParagraphs.length > 0
      ? cleanedParagraphs.map((p) => `- ${p}`).join('\n')
      : `- ${lesson.summary}`;

  const takeawayLines =
    lesson.keyTakeaways.length > 0
      ? lesson.keyTakeaways
          .slice(0, 4)
          .map((t, i) => `${i + 1}. ${t.replace(/\.$/, '')}.`)
          .join('\n')
      : `1. ${lesson.summary}`;

  const keywordLine =
    lesson.keywords.length > 0
      ? `Các từ khóa quan trọng bạn cần ghi nhớ gồm: ${lesson.keywords.slice(0, 6).join(', ')}.`
      : '';

  return `# Podcast Ôn Bài: ${lesson.title}

## Mở đầu
Chào bạn, chào mừng quay lại với chuyên mục nghe ôn bài của StudyFlow AI. Hôm nay chúng ta cùng ôn tập Bài ${lesson.order} môn ${subjectName}, với chủ đề: ${lesson.title}. Hãy thả lỏng, đeo tai nghe và lắng nghe những kiến thức trọng tâm nhất nhé.

## Các ý chính cần nắm
${mainBody}

## Tổng kết nhanh
Để chốt lại bài học hôm nay, hãy nhớ nhanh những điểm cốt lõi sau:
${takeawayLines}
${keywordLine}
Bạn đã hoàn thành phần nghe ôn bài ${lesson.title}. Chúc bạn học tập thật hiệu quả!`;
}

// ── Dual-Mode Generator (Gemini 2.5 Flash -> Offline fallback) ─────

export async function generateAudioScript(
  subjectName: string,
  lesson: StudyLesson,
  geminiApiKey?: string,
): Promise<{ script: string; usedGemini: boolean }> {
  const apiKey = geminiApiKey?.trim();
  if (!apiKey) {
    await new Promise((r) => setTimeout(r, 300));
    return { script: generateAudioScriptOffline(subjectName, lesson), usedGemini: false };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Bạn là host podcast giáo dục đại học Việt Nam. Hãy chuyển đổi bài giảng sau thành một **Kịch bản nghe ôn bài dạng Markdown** tối ưu cho Text-to-Speech (đọc thành tiếng):

Môn học: ${subjectName}
Bài ${lesson.order}: ${lesson.title}
Nội dung gốc:
"""
${lesson.contentMarkdown.slice(0, 4500)}
"""

Yêu cầu:
1. Viết bằng TIẾNG VIỆT tự nhiên, giọng văn giảng bài gần gũi, cuốn hút, dễ nghe khi đang chạy nền.
2. Cấu trúc đúng 3 phần Markdown rõ ràng:
   # Podcast Ôn Bài: ${lesson.title}
   ## Mở đầu
   ## Các ý chính
   ## Tổng kết nhanh
3. Chia thành các câu ngắn gọn, tránh ký tự đặc biệt thừa (như mũi tên, dấu ngoặc lồng nhau, bảng biểu), viết đầy đủ các ký hiệu khó đọc.
4. Độ dài khoảng 220–380 từ. Chỉ trả về nội dung Markdown thuần.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text?.trim();
    if (!text || text.length < 60) {
      throw new Error('Empty script');
    }
    return { script: text, usedGemini: true };
  } catch {
    return { script: generateAudioScriptOffline(subjectName, lesson), usedGemini: false };
  }
}

// ── Download .md helper ────────────────────────────────────────────

export function downloadMarkdownFile(filename: string, content: string): void {
  const safeName = filename
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName || 'audio-script'}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
