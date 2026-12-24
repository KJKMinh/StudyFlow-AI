import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from 'react';
import type { StudyPlan } from '../types/study';
import {
  generateAudioScriptOffline,
  parseAudioScriptToChunks,
  type AudioChunk,
} from '../lib/audioScript';

export const GOOGLE_VI_VOICE_ID = 'google-tts-vi';

export type AmbientMode = 'off' | 'rain' | 'brown' | 'white';

export interface AudioTrack {
  planId: string;
  planName: string;
  planColor: string;
  lessonId: string;
  lessonOrder: number;
  lessonTitle: string;
  scriptMarkdown: string;
}

export interface AudioContextValue {
  isSupported: boolean;
  currentTrack: AudioTrack | null;
  playlist: AudioTrack[];
  playlistIndex: number;
  chunks: AudioChunk[];
  currentChunkIndex: number;
  isPlaying: boolean;
  rate: number;
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;

  // Ambient sound
  ambientMode: AmbientMode;
  ambientVolume: number;

  // Controls
  playPlan: (plan: StudyPlan, startLessonId?: string) => void;
  playLessonWithScript: (plan: StudyPlan, lessonId: string, scriptMarkdown: string) => void;
  togglePlayPause: () => void;
  nextChunk: () => void;
  prevChunk: () => void;
  jumpToChunk: (index: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setRate: (rate: number) => void;
  setSelectedVoiceURI: (uri: string) => void;
  setAmbientMode: (mode: AmbientMode) => void;
  setAmbientVolume: (vol: number) => void;
  updateActiveTrackScript: (lessonId: string, scriptMarkdown: string) => void;
  closePlayer: () => void;
}

const AudioPlayerContext = createContext<AudioContextValue | undefined>(undefined);

// ── Pure Web Audio API Ambient Noise Synthesizer ───────────────────

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.25;
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public start(mode: AmbientMode, volume: number) {
    this.stopSource();
    if (mode === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.gainNode) return;

    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    if (mode === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.28;
      }
    } else if (mode === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
        b6 = white * 0.115926;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'rain' ? 1400 : mode === 'brown' ? 500 : 2200;

    source.connect(filter);
    filter.connect(this.gainNode);

    this.gainNode.gain.setTargetAtTime(volume * 0.45, ctx.currentTime, 0.08);
    source.start(0);
    this.sourceNode = source;
  }

  public setVolume(volume: number) {
    if (this.ctx && this.gainNode) {
      this.gainNode.gain.setTargetAtTime(volume * 0.45, this.ctx.currentTime, 0.05);
    }
  }

  private stopSource() {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }
  }

  public stopAll() {
    this.stopSource();
  }
}

// ── Provider ───────────────────────────────────────────────────────

export function AudioProvider({ children }: { children: ReactNode }) {
  const hasSpeechSynthesis = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isSupported = typeof window !== 'undefined';

  const [playlist, setPlaylist] = useState<AudioTrack[]>([]);
  const [playlistIndex, setPlaylistIndex] = useState(0);
  const [chunks, setChunks] = useState<AudioChunk[]>([]);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [rate, setRateState] = useState<number>(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  // Default to Free Online Vietnamese Google TTS via /api/tts
  const [selectedVoiceURI, setSelectedVoiceURIState] = useState<string>(GOOGLE_VI_VOICE_ID);

  const [ambientMode, setAmbientModeState] = useState<AmbientMode>('off');
  const [ambientVolume, setAmbientVolumeState] = useState<number>(0.3);

  // Refs for race-condition-safe callbacks & HTMLAudioElement lifecycle
  const sessionTokenRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadCacheRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const objectUrlsRef = useRef<string[]>([]);

  const playlistRef = useRef<AudioTrack[]>([]);
  const playlistIndexRef = useRef(0);
  const chunksRef = useRef<AudioChunk[]>([]);
  const currentChunkIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const rateRef = useRef(1);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const voiceURIRef = useRef<string>(GOOGLE_VI_VOICE_ID);
  const ambientEngineRef = useRef<AmbientEngine | null>(null);

  if (!ambientEngineRef.current && typeof window !== 'undefined') {
    ambientEngineRef.current = new AmbientEngine();
  }
  if (!audioRef.current && typeof window !== 'undefined') {
    audioRef.current = new Audio();
  }

  // Sync refs
  playlistRef.current = playlist;
  playlistIndexRef.current = playlistIndex;
  chunksRef.current = chunks;
  currentChunkIndexRef.current = currentChunkIndex;
  isPlayingRef.current = isPlaying;
  rateRef.current = rate;
  voicesRef.current = voices;
  voiceURIRef.current = selectedVoiceURI;

  // ── Load system Web Speech voices as secondary/fallback option ──
  useEffect(() => {
    if (!hasSpeechSynthesis) return;

    const loadVoices = () => {
      const raw = window.speechSynthesis.getVoices();
      if (!raw || raw.length === 0) return;

      const sorted = [...raw].sort((a, b) => {
        const aVi = a.lang.toLowerCase().startsWith('vi') ? 0 : 1;
        const bVi = b.lang.toLowerCase().startsWith('vi') ? 0 : 1;
        if (aVi !== bVi) return aVi - bVi;
        return a.name.localeCompare(b.name);
      });
      setVoices(sorted);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      objectUrlsRef.current = [];
      ambientEngineRef.current?.stopAll();
    };
  }, [hasSpeechSynthesis]);

  // ── Google TTS Proxy fetcher & preloader ─────────────────────────

  const fetchTtsBlobUrl = useCallback((speakText: string): Promise<string | null> => {
    const key = speakText.trim();
    if (!key) return Promise.resolve(null);

    const cached = preloadCacheRef.current.get(key);
    if (cached) return cached;

    const promise = (async () => {
      try {
        const url = `/api/tts?text=${encodeURIComponent(key)}&lang=vi`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.size < 100) return null;
        const objUrl = URL.createObjectURL(blob);
        objectUrlsRef.current.push(objUrl);
        return objUrl;
      } catch {
        return null;
      }
    })();

    preloadCacheRef.current.set(key, promise);
    return promise;
  }, []);

  const preloadNextChunk = useCallback(
    (trackList: AudioTrack[], trackIdx: number, chunkList: AudioChunk[], chunkIdx: number) => {
      if (voiceURIRef.current !== GOOGLE_VI_VOICE_ID) return;
      const nextChunk = chunkList[chunkIdx + 1];
      if (nextChunk) {
        void fetchTtsBlobUrl(nextChunk.speakText);
        return;
      }
      // Preload first chunk of next lesson in playlist
      const nextTrack = trackList[trackIdx + 1];
      if (nextTrack) {
        const nextTrackChunks = parseAudioScriptToChunks(nextTrack.scriptMarkdown);
        if (nextTrackChunks[0]) {
          void fetchTtsBlobUrl(nextTrackChunks[0].speakText);
        }
      }
    },
    [fetchTtsBlobUrl],
  );

  // ── Clean stop helper ────────────────────────────────────────────

  const stopAllSpeech = useCallback(() => {
    sessionTokenRef.current += 1;

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.src = '';
    }

    if (hasSpeechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [hasSpeechSynthesis]);

  // ── Fallback Web Speech API utterance speaker ────────────────────

  const speakWithWebSpeech = useCallback(
    (
      speakText: string,
      token: number,
      onAdvance: () => void,
    ) => {
      if (!hasSpeechSynthesis) {
        setIsPlaying(false);
        isPlayingRef.current = false;
        return;
      }

      const utterance = new SpeechSynthesisUtterance(speakText);
      utterance.rate = rateRef.current;
      utterance.lang = 'vi-VN';

      const voice =
        voiceURIRef.current !== GOOGLE_VI_VOICE_ID
          ? voicesRef.current.find((v) => v.voiceURI === voiceURIRef.current)
          : voicesRef.current.find((v) => v.lang.toLowerCase().startsWith('vi'));

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      utterance.onend = () => {
        if (sessionTokenRef.current !== token) return;
        onAdvance();
      };

      utterance.onerror = (ev) => {
        if (sessionTokenRef.current !== token) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        onAdvance();
      };

      window.speechSynthesis.speak(utterance);
    },
    [hasSpeechSynthesis],
  );

  // ── Core Hybrid Chunk Player ─────────────────────────────────────

  const speakChunkAt = useCallback(
    (
      trackList: AudioTrack[],
      trackIdx: number,
      chunkList: AudioChunk[],
      chunkIdx: number,
    ) => {
      stopAllSpeech();
      const token = sessionTokenRef.current;

      if (chunkIdx < 0 || chunkIdx >= chunkList.length) {
        // Auto-advance to next track in playlist
        const nextIdx = trackIdx + 1;
        if (nextIdx < trackList.length) {
          const nextTrack = trackList[nextIdx];
          const nextChunks = parseAudioScriptToChunks(nextTrack.scriptMarkdown);
          setPlaylistIndex(nextIdx);
          playlistIndexRef.current = nextIdx;
          setChunks(nextChunks);
          chunksRef.current = nextChunks;
          setCurrentChunkIndex(0);
          currentChunkIndexRef.current = 0;

          if (nextChunks.length > 0) {
            speakChunkAt(trackList, nextIdx, nextChunks, 0);
          } else {
            setIsPlaying(false);
            isPlayingRef.current = false;
          }
        } else {
          setIsPlaying(false);
          isPlayingRef.current = false;
        }
        return;
      }

      setCurrentChunkIndex(chunkIdx);
      currentChunkIndexRef.current = chunkIdx;
      setIsPlaying(true);
      isPlayingRef.current = true;

      const chunk = chunkList[chunkIdx];
      const advance = () =>
        speakChunkAt(
          playlistRef.current,
          playlistIndexRef.current,
          chunksRef.current,
          chunkIdx + 1,
        );

      // Mode A: Online Vietnamese Google TTS via /api/tts + HTMLAudioElement
      if (voiceURIRef.current === GOOGLE_VI_VOICE_ID && audioRef.current) {
        // Preload next chunk in parallel so transitions are seamless
        preloadNextChunk(trackList, trackIdx, chunkList, chunkIdx);

        void (async () => {
          const blobUrl = await fetchTtsBlobUrl(chunk.speakText);
          if (sessionTokenRef.current !== token) return;

          if (!blobUrl || !audioRef.current) {
            // Automatic fallback to Web Speech API if proxy/network unavailable
            speakWithWebSpeech(chunk.speakText, token, advance);
            return;
          }

          const audio = audioRef.current;
          audio.src = blobUrl;
          audio.playbackRate = rateRef.current;

          audio.onended = () => {
            if (sessionTokenRef.current !== token) return;
            advance();
          };

          audio.onerror = () => {
            if (sessionTokenRef.current !== token) return;
            speakWithWebSpeech(chunk.speakText, token, advance);
          };

          try {
            await audio.play();
            audio.playbackRate = rateRef.current;
          } catch {
            if (sessionTokenRef.current !== token) return;
            speakWithWebSpeech(chunk.speakText, token, advance);
          }
        })();
        return;
      }

      // Mode B: System Web Speech API voice
      speakWithWebSpeech(chunk.speakText, token, advance);
    },
    [stopAllSpeech, preloadNextChunk, fetchTtsBlobUrl, speakWithWebSpeech],
  );

  // ── Public Controls ──────────────────────────────────────────────

  const buildTracksFromPlan = (
    plan: StudyPlan,
    overrideLessonId?: string,
    overrideScript?: string,
  ): AudioTrack[] =>
    plan.lessons.map((l) => ({
      planId: plan.id,
      planName: plan.subjectName,
      planColor: plan.color,
      lessonId: l.id,
      lessonOrder: l.order,
      lessonTitle: l.title,
      scriptMarkdown:
        l.id === overrideLessonId && overrideScript
          ? overrideScript
          : l.audioScriptMarkdown || generateAudioScriptOffline(plan.subjectName, l),
    }));

  const playPlan = useCallback(
    (plan: StudyPlan, startLessonId?: string) => {
      if (plan.lessons.length === 0) return;
      const tracks = buildTracksFromPlan(plan);
      const startIdx = startLessonId
        ? Math.max(0, tracks.findIndex((t) => t.lessonId === startLessonId))
        : 0;
      const firstChunks = parseAudioScriptToChunks(tracks[startIdx].scriptMarkdown);

      setPlaylist(tracks);
      playlistRef.current = tracks;
      setPlaylistIndex(startIdx);
      playlistIndexRef.current = startIdx;
      setChunks(firstChunks);
      chunksRef.current = firstChunks;
      setCurrentChunkIndex(0);
      currentChunkIndexRef.current = 0;

      if (firstChunks.length > 0) {
        speakChunkAt(tracks, startIdx, firstChunks, 0);
      }
    },
    [speakChunkAt],
  );

  const playLessonWithScript = useCallback(
    (plan: StudyPlan, lessonId: string, scriptMarkdown: string) => {
      if (plan.lessons.length === 0) return;
      const tracks = buildTracksFromPlan(plan, lessonId, scriptMarkdown);
      const startIdx = Math.max(0, tracks.findIndex((t) => t.lessonId === lessonId));
      const firstChunks = parseAudioScriptToChunks(tracks[startIdx].scriptMarkdown);

      setPlaylist(tracks);
      playlistRef.current = tracks;
      setPlaylistIndex(startIdx);
      playlistIndexRef.current = startIdx;
      setChunks(firstChunks);
      chunksRef.current = firstChunks;
      setCurrentChunkIndex(0);
      currentChunkIndexRef.current = 0;

      if (firstChunks.length > 0) {
        speakChunkAt(tracks, startIdx, firstChunks, 0);
      }
    },
    [speakChunkAt],
  );

  const togglePlayPause = useCallback(() => {
    if (playlistRef.current.length === 0 || chunksRef.current.length === 0) return;

    if (isPlayingRef.current) {
      // Pause smoothly
      if (voiceURIRef.current === GOOGLE_VI_VOICE_ID && audioRef.current && audioRef.current.src) {
        audioRef.current.pause();
      } else {
        stopAllSpeech();
      }
      setIsPlaying(false);
      isPlayingRef.current = false;
    } else {
      // Resume mid-sentence if HTMLAudioElement is paused on current chunk
      if (
        voiceURIRef.current === GOOGLE_VI_VOICE_ID &&
        audioRef.current &&
        audioRef.current.src &&
        !audioRef.current.ended &&
        audioRef.current.paused
      ) {
        audioRef.current.playbackRate = rateRef.current;
        void audioRef.current.play();
        setIsPlaying(true);
        isPlayingRef.current = true;
      } else {
        speakChunkAt(
          playlistRef.current,
          playlistIndexRef.current,
          chunksRef.current,
          currentChunkIndexRef.current,
        );
      }
    }
  }, [stopAllSpeech, speakChunkAt]);

  const jumpToChunk = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(chunksRef.current.length - 1, idx));
      setCurrentChunkIndex(clamped);
      currentChunkIndexRef.current = clamped;
      if (isPlayingRef.current) {
        speakChunkAt(playlistRef.current, playlistIndexRef.current, chunksRef.current, clamped);
      } else {
        stopAllSpeech();
      }
    },
    [stopAllSpeech, speakChunkAt],
  );

  const nextChunk = useCallback(() => {
    if (currentChunkIndexRef.current < chunksRef.current.length - 1) {
      jumpToChunk(currentChunkIndexRef.current + 1);
    } else if (playlistIndexRef.current < playlistRef.current.length - 1) {
      const nextIdx = playlistIndexRef.current + 1;
      const nextChunks = parseAudioScriptToChunks(playlistRef.current[nextIdx].scriptMarkdown);
      setPlaylistIndex(nextIdx);
      playlistIndexRef.current = nextIdx;
      setChunks(nextChunks);
      chunksRef.current = nextChunks;
      setCurrentChunkIndex(0);
      currentChunkIndexRef.current = 0;
      if (isPlayingRef.current && nextChunks.length > 0) {
        speakChunkAt(playlistRef.current, nextIdx, nextChunks, 0);
      } else {
        stopAllSpeech();
      }
    }
  }, [jumpToChunk, speakChunkAt, stopAllSpeech]);

  const prevChunk = useCallback(() => {
    if (currentChunkIndexRef.current > 0) {
      jumpToChunk(currentChunkIndexRef.current - 1);
    } else if (playlistIndexRef.current > 0) {
      const prevIdx = playlistIndexRef.current - 1;
      const prevChunks = parseAudioScriptToChunks(playlistRef.current[prevIdx].scriptMarkdown);
      setPlaylistIndex(prevIdx);
      playlistIndexRef.current = prevIdx;
      setChunks(prevChunks);
      chunksRef.current = prevChunks;
      setCurrentChunkIndex(0);
      currentChunkIndexRef.current = 0;
      if (isPlayingRef.current && prevChunks.length > 0) {
        speakChunkAt(playlistRef.current, prevIdx, prevChunks, 0);
      } else {
        stopAllSpeech();
      }
    }
  }, [jumpToChunk, speakChunkAt, stopAllSpeech]);

  const nextTrack = useCallback(() => {
    if (playlistIndexRef.current >= playlistRef.current.length - 1) return;
    stopAllSpeech();
    const nextIdx = playlistIndexRef.current + 1;
    const nextChunks = parseAudioScriptToChunks(playlistRef.current[nextIdx].scriptMarkdown);
    setPlaylistIndex(nextIdx);
    playlistIndexRef.current = nextIdx;
    setChunks(nextChunks);
    chunksRef.current = nextChunks;
    setCurrentChunkIndex(0);
    currentChunkIndexRef.current = 0;
    if (nextChunks.length > 0) {
      speakChunkAt(playlistRef.current, nextIdx, nextChunks, 0);
    }
  }, [stopAllSpeech, speakChunkAt]);

  const prevTrack = useCallback(() => {
    if (playlistIndexRef.current <= 0) return;
    stopAllSpeech();
    const prevIdx = playlistIndexRef.current - 1;
    const prevChunks = parseAudioScriptToChunks(playlistRef.current[prevIdx].scriptMarkdown);
    setPlaylistIndex(prevIdx);
    playlistIndexRef.current = prevIdx;
    setChunks(prevChunks);
    chunksRef.current = prevChunks;
    setCurrentChunkIndex(0);
    currentChunkIndexRef.current = 0;
    if (prevChunks.length > 0) {
      speakChunkAt(playlistRef.current, prevIdx, prevChunks, 0);
    }
  }, [stopAllSpeech, speakChunkAt]);

  const setRate = useCallback(
    (nextRate: number) => {
      setRateState(nextRate);
      rateRef.current = nextRate;
      if (voiceURIRef.current === GOOGLE_VI_VOICE_ID && audioRef.current) {
        audioRef.current.playbackRate = nextRate;
      } else if (isPlayingRef.current) {
        speakChunkAt(
          playlistRef.current,
          playlistIndexRef.current,
          chunksRef.current,
          currentChunkIndexRef.current,
        );
      }
    },
    [speakChunkAt],
  );

  const setSelectedVoiceURI = useCallback(
    (uri: string) => {
      setSelectedVoiceURIState(uri);
      voiceURIRef.current = uri;
      if (isPlayingRef.current) {
        speakChunkAt(
          playlistRef.current,
          playlistIndexRef.current,
          chunksRef.current,
          currentChunkIndexRef.current,
        );
      } else {
        stopAllSpeech();
      }
    },
    [speakChunkAt, stopAllSpeech],
  );

  const setAmbientMode = useCallback(
    (mode: AmbientMode) => {
      setAmbientModeState(mode);
      ambientEngineRef.current?.start(mode, ambientVolume);
    },
    [ambientVolume],
  );

  const setAmbientVolume = useCallback((vol: number) => {
    setAmbientVolumeState(vol);
    ambientEngineRef.current?.setVolume(vol);
  }, []);

  const updateActiveTrackScript = useCallback(
    (lessonId: string, scriptMarkdown: string) => {
      const updated = playlistRef.current.map((t) =>
        t.lessonId === lessonId ? { ...t, scriptMarkdown } : t,
      );
      setPlaylist(updated);
      playlistRef.current = updated;

      const cur = updated[playlistIndexRef.current];
      if (cur && cur.lessonId === lessonId) {
        const nextChunks = parseAudioScriptToChunks(scriptMarkdown);
        setChunks(nextChunks);
        chunksRef.current = nextChunks;
        const clamped = Math.min(currentChunkIndexRef.current, Math.max(0, nextChunks.length - 1));
        setCurrentChunkIndex(clamped);
        currentChunkIndexRef.current = clamped;
        if (isPlayingRef.current && nextChunks.length > 0) {
          speakChunkAt(updated, playlistIndexRef.current, nextChunks, clamped);
        }
      }
    },
    [speakChunkAt],
  );

  const closePlayer = useCallback(() => {
    stopAllSpeech();
    ambientEngineRef.current?.stopAll();
    setAmbientModeState('off');
    setIsPlaying(false);
    isPlayingRef.current = false;
    setPlaylist([]);
    setChunks([]);
    setPlaylistIndex(0);
    setCurrentChunkIndex(0);
  }, [stopAllSpeech]);

  const currentTrack = playlist[playlistIndex] ?? null;

  return (
    <AudioPlayerContext.Provider
      value={{
        isSupported,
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
        playPlan,
        playLessonWithScript,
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
        updateActiveTrackScript,
        closePlayer,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
}
