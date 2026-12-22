export interface SheetGateWindow {
  startTime: number | null;
  stopAtTime: number | null;
  nextStartTime: number | null;
}

export function getSheetGateWindow(
  lines: ParsedLyricLine[],
  activeLineIndex: number,
): SheetGateWindow {
  if (activeLineIndex < 0 || activeLineIndex >= lines.length) {
    return { startTime: null, stopAtTime: null, nextStartTime: null };
  }

  const current = lines[activeLineIndex];
  const next = lines[activeLineIndex + 1];

  const startTime = current?.startTime ?? null;
  const rawEnd = current?.endTime ?? next?.startTime ?? null;
  const nextStartTime = next?.startTime ?? null;

  if (rawEnd === null) {
    return { startTime, stopAtTime: null, nextStartTime };
  }

  const stopAtTime =
    startTime !== null
      ? Math.max(startTime + 0.25, Number((rawEnd - 0.08).toFixed(3)))
      : Math.max(0.25, Number((rawEnd - 0.08).toFixed(3)));

  return { startTime, stopAtTime, nextStartTime };
}

export function shouldPauseForSheetGate(params: {
  enabled: boolean;
  isPlaying: boolean;
  playbackTime: number;
  activeLineIndex: number;
  lines: ParsedLyricLine[];
  sessionCompleted: boolean;
}): boolean {
  const {
    enabled,
    isPlaying,
    playbackTime,
    activeLineIndex,
    lines,
    sessionCompleted,
  } = params;
  if (!enabled || !isPlaying || sessionCompleted) return false;

  const { stopAtTime } = getSheetGateWindow(lines, activeLineIndex);
  if (stopAtTime === null) return false;

  return playbackTime >= stopAtTime;
}

export interface SheetResumeAction {
  shouldPlay: boolean;
  seekToSeconds: number | null;
}

export function getResumeActionOnSheetAdvance(params: {
  enabled: boolean;
  nextLineIndex: number;
  lines: ParsedLyricLine[];
  playbackTime: number;
  isPlaying: boolean;
  wasGatePaused: boolean;
}): SheetResumeAction {
  const {
    enabled,
    nextLineIndex,
    lines,
    playbackTime,
    isPlaying,
    wasGatePaused,
  } = params;
  if (!enabled) {
    return { shouldPlay: false, seekToSeconds: null };
  }

  const nextLine = lines[nextLineIndex];
  if (!nextLine || nextLine.startTime === null) {
    return { shouldPlay: wasGatePaused, seekToSeconds: null };
  }

  const nextStart = nextLine.startTime;
  const nextEnd = nextLine.endTime ?? Infinity;

  if (wasGatePaused) {
    const needsSeek = Math.abs(playbackTime - nextStart) > 0.45;
    return {
      shouldPlay: true,
      seekToSeconds: needsSeek ? nextStart : null,
    };
  }

  if (
    isPlaying &&
    (playbackTime < nextStart - 0.35 || playbackTime >= nextEnd)
  ) {
    return {
      shouldPlay: true,
      seekToSeconds: nextStart,
    };
  }

  return { shouldPlay: false, seekToSeconds: null };
}
