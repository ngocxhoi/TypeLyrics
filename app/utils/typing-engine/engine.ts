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

export function shuffleLines<T>(
  items: T[],
  rng: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function buildTypingLines(
  rawLines: ParsedLyricLine[],
  mode: TypingMode,
  rng: () => number = Math.random,
): TypingLine[] {
  const cleaned = rawLines
    .map((l) => ({
      lineNumber: l.lineNumber,
      text: l.content.normalize("NFC").trim(),
      startTime: l.startTime,
      endTime: l.endTime,
    }))
    .filter((l) => l.text.length > 0);

  if (mode === "random") {
    return shuffleLines(cleaned, rng);
  }
  return cleaned;
}

export function createTypingSession(
  rawLines: ParsedLyricLine[],
  mode: TypingMode,
  timedLimitSeconds = 60,
  rng: () => number = Math.random,
): TypingSessionState {
  const lines = buildTypingLines(rawLines, mode, rng);
  const lineStatuses = lines.map((line) =>
    Array.from(line.text).map(() => "pending" as CharStatus),
  );

  return {
    mode,
    timedLimitSeconds,
    lines,
    activeLineIndex: 0,
    cursorIndex: 0,
    typedInLine: [],
    lineStatuses,
    status: "idle",
    startedAtMs: null,
    pausedAtMs: null,
    accumulatedPauseMs: 0,
    completedAtMs: null,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    incorrectKeystrokes: 0,
    maxWpm: 0,
    timeline: [],
    mistakes: [],
    listeningRevealed: mode !== "listening",
  };
}

export function getElapsedMs(state: TypingSessionState, nowMs: number): number {
  if (state.startedAtMs === null) return 0;
  const endRef =
    state.status === "completed" && state.completedAtMs !== null
      ? state.completedAtMs
      : state.status === "paused" && state.pausedAtMs !== null
        ? state.pausedAtMs
        : nowMs;
  return Math.max(0, endRef - state.startedAtMs - state.accumulatedPauseMs);
}

export function computeMetrics(
  state: TypingSessionState,
  nowMs: number,
): TypingMetrics {
  const elapsedMs = getElapsedMs(state, nowMs);
  const elapsedMinutes = elapsedMs / 60000;

  let currentCorrect = 0;
  let currentIncorrect = 0;
  let totalTargetChars = 0;
  let completedTargetChars = 0;

  for (let i = 0; i < state.lines.length; i++) {
    const statuses = state.lineStatuses[i] ?? [];
    totalTargetChars += statuses.length;
    for (const s of statuses) {
      if (s === "correct") {
        currentCorrect++;
        completedTargetChars++;
      } else if (s === "incorrect") {
        currentIncorrect++;
        completedTargetChars++;
      }
    }
  }

  const totalTyped = Math.max(
    state.totalKeystrokes,
    currentCorrect + currentIncorrect,
  );
  const correctChars = currentCorrect;
  const incorrectChars = currentIncorrect;

  const safeMinutes = Math.max(elapsedMinutes, 1 / 60);
  const wpm = elapsedMs >= 500 ? Math.round(correctChars / 5 / safeMinutes) : 0;
  const rawWpm =
    elapsedMs >= 500 ? Math.round(totalTyped / 5 / safeMinutes) : 0;

  const accuracyDenominator =
    state.correctKeystrokes + state.incorrectKeystrokes;
  const accuracy =
    accuracyDenominator > 0
      ? Number(
          ((state.correctKeystrokes / accuracyDenominator) * 100).toFixed(1),
        )
      : 100;

  const errorRate =
    accuracyDenominator > 0
      ? Number(
          ((state.incorrectKeystrokes / accuracyDenominator) * 100).toFixed(1),
        )
      : 0;

  const completionPct =
    totalTargetChars > 0
      ? Number(
          Math.min(
            100,
            (completedTargetChars / totalTargetChars) * 100,
          ).toFixed(1),
        )
      : 0;

  return {
    wpm,
    rawWpm,
    maxWpm: Math.max(state.maxWpm, wpm),
    accuracy,
    correctChars,
    incorrectChars,
    totalChars: totalTyped,
    completionPct,
    elapsedMs,
    errorRate,
  };
}

function recordTimelineSample(
  state: TypingSessionState,
  nowMs: number,
): WpmSample[] {
  const metrics = computeMetrics(state, nowMs);
  const sec = Math.max(1, Math.floor(metrics.elapsedMs / 1000));
  const last = state.timeline[state.timeline.length - 1];
  if (last && last.second === sec) {
    const updated = [...state.timeline];
    updated[updated.length - 1] = {
      second: sec,
      wpm: metrics.wpm,
      rawWpm: metrics.rawWpm,
    };
    return updated;
  }
  return [
    ...state.timeline,
    { second: sec, wpm: metrics.wpm, rawWpm: metrics.rawWpm },
  ];
}

export function processCharacterInput(
  state: TypingSessionState,
  inputChar: string,
  nowMs: number,
): TypingSessionState {
  if (
    state.status === "completed" ||
    state.status === "paused" ||
    state.lines.length === 0
  ) {
    return state;
  }

  const normalizedChar = inputChar.normalize("NFC");
  if (!normalizedChar) return state;

  const activeLine = state.lines[state.activeLineIndex];
  if (!activeLine) return state;

  const targetChars = Array.from(activeLine.text);
  const startedAtMs = state.startedAtMs ?? nowMs;

  if (state.cursorIndex >= targetChars.length) {
    if (normalizedChar === " " || normalizedChar === "\n") {
      return advanceToNextLine(
        { ...state, startedAtMs, status: "active" },
        nowMs,
      );
    }
    return state;
  }

  const expectedChar = targetChars[state.cursorIndex];
  const isCorrect = normalizedChar === expectedChar;

  const nextStatuses = state.lineStatuses.map((row, idx) =>
    idx === state.activeLineIndex ? [...row] : row,
  );
  nextStatuses[state.activeLineIndex]![state.cursorIndex] = isCorrect
    ? "correct"
    : "incorrect";

  const nextTypedInLine = [...state.typedInLine];
  nextTypedInLine[state.cursorIndex] = normalizedChar;

  const nextCursor = state.cursorIndex + 1;

  let nextState: TypingSessionState = {
    ...state,
    status: "active",
    startedAtMs,
    cursorIndex: nextCursor,
    typedInLine: nextTypedInLine,
    lineStatuses: nextStatuses,
    totalKeystrokes: state.totalKeystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (isCorrect ? 1 : 0),
    incorrectKeystrokes: state.incorrectKeystrokes + (isCorrect ? 0 : 1),
    mistakes: isCorrect
      ? state.mistakes
      : [
          ...state.mistakes,
          {
            expected: expectedChar!,
            actual: normalizedChar,
            lineIndex: state.activeLineIndex,
            charIndex: state.cursorIndex,
          },
        ],
  };

  const liveMetrics = computeMetrics(nextState, nowMs);
  nextState = {
    ...nextState,
    maxWpm: Math.max(nextState.maxWpm, liveMetrics.wpm),
    timeline: recordTimelineSample(nextState, nowMs),
  };

  // Auto-advance when the user finishes the current line
  if (nextCursor >= targetChars.length) {
    if (state.mode === "listening") {
      nextState = { ...nextState, listeningRevealed: true };
    }
    return advanceToNextLine(nextState, nowMs);
  }

  return nextState;
}

export function advanceToNextLine(
  state: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  const isLastLine = state.activeLineIndex >= state.lines.length - 1;
  if (isLastLine) {
    return completeSession(state, nowMs);
  }

  return {
    ...state,
    activeLineIndex: state.activeLineIndex + 1,
    cursorIndex: 0,
    typedInLine: [],
    listeningRevealed: state.mode !== "listening",
  };
}

export function processBackspace(
  state: TypingSessionState,
): TypingSessionState {
  if (
    state.status === "completed" ||
    state.status === "paused" ||
    state.lines.length === 0
  ) {
    return state;
  }

  if (state.cursorIndex > 0) {
    const prevIdx = state.cursorIndex - 1;
    const nextStatuses = state.lineStatuses.map((row, idx) =>
      idx === state.activeLineIndex ? [...row] : row,
    );
    nextStatuses[state.activeLineIndex]![prevIdx] = "pending";

    const nextTyped = [...state.typedInLine];
    nextTyped.pop();

    return {
      ...state,
      cursorIndex: prevIdx,
      typedInLine: nextTyped,
      lineStatuses: nextStatuses,
    };
  }

  // Allow stepping back to the previous line when in full/line mode if at start of line
  if (state.activeLineIndex > 0 && state.mode === "full") {
    const prevLineIdx = state.activeLineIndex - 1;
    const prevLineChars = Array.from(state.lines[prevLineIdx]!.text);
    return {
      ...state,
      activeLineIndex: prevLineIdx,
      cursorIndex: prevLineChars.length,
      typedInLine: prevLineChars,
    };
  }

  return state;
}

export function pauseSession(
  state: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (state.status !== "active") return state;
  return {
    ...state,
    status: "paused",
    pausedAtMs: nowMs,
  };
}

export function resumeSession(
  state: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (state.status !== "paused" || state.pausedAtMs === null) return state;
  const pausedDuration = Math.max(0, nowMs - state.pausedAtMs);
  return {
    ...state,
    status: "active",
    pausedAtMs: null,
    accumulatedPauseMs: state.accumulatedPauseMs + pausedDuration,
  };
}

export function completeSession(
  state: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (state.status === "completed") return state;
  const completedState: TypingSessionState = {
    ...state,
    status: "completed",
    completedAtMs: nowMs,
    listeningRevealed: true,
  };
  const finalTimeline = recordTimelineSample(completedState, nowMs);
  const metrics = computeMetrics(completedState, nowMs);
  return {
    ...completedState,
    timeline: finalTimeline,
    maxWpm: Math.max(completedState.maxWpm, metrics.wpm),
  };
}

export function tickTimedSession(
  state: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (state.status !== "active") return state;
  const elapsedMs = getElapsedMs(state, nowMs);
  if (state.mode === "timed" && elapsedMs >= state.timedLimitSeconds * 1000) {
    return completeSession(state, nowMs);
  }
  return {
    ...state,
    timeline: recordTimelineSample(state, nowMs),
  };
}

export function revealListeningLine(
  state: TypingSessionState,
): TypingSessionState {
  if (state.mode !== "listening") return state;
  return {
    ...state,
    listeningRevealed: true,
  };
}

export function generateTokenFromLine(line?: string) {
  const tokens: Array<{ chars: string[]; startIdx: number; isSpace: boolean }> =
    [];
  if (!line) return tokens;

  const chars = Array.from(line);

  let idx = 0;
  while (idx < chars.length) {
    const isSpace = /\s/.test(chars[idx]!);
    const startIdx = idx;
    const group: string[] = [];
    while (idx < chars.length && /\s/.test(chars[idx]!) === isSpace) {
      group.push(chars[idx]!);
      idx++;
    }
    tokens.push({ chars: group, startIdx, isSpace });
  }

  return tokens;
}
