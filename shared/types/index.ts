export type AppPage =
  "home" | "practice" | "results" | "history" | "profile" | "settings";
export type FontSizeOption = "md" | "lg" | "xl";
export type CaretStyleOption = "line" | "block" | "underline";
export type ThemeOption = "obsidian" | "carbon" | "midnight";

export interface ParsedLyricLine {
  lineNumber: number;
  content: string;
  startTime: number | null;
  endTime: number | null;
}

export interface ParsedLyricsResult {
  lines: ParsedLyricLine[];
  isTimestamped: boolean;
  plainText: string;
  title?: string;
  artist?: string;
}

export type TypingMode = "full" | "line" | "timed" | "random" | "listening";

export type CharStatus = "pending" | "correct" | "incorrect";

export interface TypingLine {
  lineNumber: number;
  text: string;
  startTime: number | null;
  endTime: number | null;
}

export interface WpmSample {
  second: number;
  wpm: number;
  rawWpm: number;
}

export interface TypingMetrics {
  wpm: number;
  rawWpm: number;
  maxWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  completionPct: number;
  elapsedMs: number;
  errorRate: number;
}

export interface MistakeRecord {
  expected: string;
  actual: string;
  lineIndex: number;
  charIndex: number;
}

export interface TypingSessionState {
  mode: TypingMode;
  timedLimitSeconds: number;
  lines: TypingLine[];
  activeLineIndex: number;
  cursorIndex: number;
  typedInLine: string[];
  lineStatuses: CharStatus[][];
  status: "idle" | "active" | "paused" | "completed";
  startedAtMs: number | null;
  pausedAtMs: number | null;
  accumulatedPauseMs: number;
  completedAtMs: number | null;
  totalKeystrokes: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  maxWpm: number;
  timeline: WpmSample[];
  mistakes: MistakeRecord[];
  listeningRevealed: boolean;
}

export interface UserSettingsState {
  theme: ThemeOption;
  fontSize: FontSizeOption;
  typingMode: TypingMode;
  caretStyle: CaretStyleOption;
  autoScroll: boolean;
  soundEnabled: boolean;
  youtubeSyncEnabled: boolean;
  stepSyncEnabled: boolean;
}

export interface ActiveSongData {
  id: number | null;
  curatedSlug?: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  duration: number;
  lyricsId: number | null;
  rawLyrics: string;
  lines: ParsedLyricLine[];
  isTimestamped: boolean;
  source: string;
}

export interface SessionResultSummary {
  id?: number | string;
  songId: number | null;
  youtubeVideoId: string;
  songTitle: string;
  songArtist: string;
  thumbnailUrl: string;
  typingMode: TypingMode;
  duration: number;
  wpm: number;
  rawWpm: number;
  maxWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  completionPct: number;
  timeline: WpmSample[];
  mistakes: MistakeRecord[];
  completedAt: string;
}

export interface AuthUserSummary {
  id: number;
  email: string;
  displayName: string;
}

// YT Types
export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

export interface YouTubePlayerHandle {
  seekTo: (seconds: number) => void;
  play: () => void;
  pause: () => void;
}

export interface YouTubePlayerProps {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  onTimeUpdate: (seconds: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
}
