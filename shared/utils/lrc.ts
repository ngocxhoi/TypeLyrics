const LRC_TAG_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LRC_META_REGEX = /^\[(ti|ar|al|au|by|offset|re|ve):(.*)\]$/i;

export function sanitizeLyricsInput(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .normalize("NFC")
    .trim();
}

function parseTimestampMs(
  minutesStr: string,
  secondsStr: string,
  fracStr?: string,
): number {
  const minutes = Number(minutesStr);
  const seconds = Number(secondsStr);
  let fractionSeconds = 0;
  if (fracStr) {
    if (fracStr.length === 1) {
      fractionSeconds = Number(fracStr) / 10;
    } else if (fracStr.length === 2) {
      fractionSeconds = Number(fracStr) / 100;
    } else {
      fractionSeconds = Number(fracStr) / 1000;
    }
  }
  return minutes * 60 + seconds + fractionSeconds;
}

export function parseLyrics(rawInput: string): ParsedLyricsResult {
  const sanitized = sanitizeLyricsInput(rawInput);
  if (!sanitized) {
    return {
      lines: [],
      isTimestamped: false,
      plainText: "",
    };
  }

  const rawLines = sanitized.split("\n");
  let title: string | undefined;
  let artist: string | undefined;
  let offsetSeconds = 0;

  const timedEntries: Array<{ startTime: number; content: string }> = [];
  const plainEntries: string[] = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    const metaMatch = line.match(LRC_META_REGEX);
    if (metaMatch) {
      const key = metaMatch[1].toLowerCase();
      const value = metaMatch[2].trim();
      if (key === "ti" && value) title = value;
      if (key === "ar" && value) artist = value;
      if (key === "offset") {
        const parsedOffset = Number(value);
        if (Number.isFinite(parsedOffset)) {
          offsetSeconds = parsedOffset / 1000;
        }
      }
      continue;
    }

    const tags: number[] = [];
    LRC_TAG_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = LRC_TAG_REGEX.exec(line)) !== null) {
      tags.push(parseTimestampMs(match[1], match[2], match[3]));
    }

    const textOnly = line.replace(LRC_TAG_REGEX, "").trim();
    if (!textOnly) continue;

    if (tags.length > 0) {
      for (const t of tags) {
        timedEntries.push({
          startTime: Math.max(0, Number((t + offsetSeconds).toFixed(3))),
          content: textOnly,
        });
      }
    } else {
      plainEntries.push(textOnly);
    }
  }

  if (timedEntries.length > 0) {
    timedEntries.sort((a, b) => a.startTime - b.startTime);
    const lines: ParsedLyricLine[] = timedEntries.map((entry, idx) => {
      const next = timedEntries[idx + 1];
      return {
        lineNumber: idx + 1,
        content: entry.content,
        startTime: entry.startTime,
        endTime: next ? next.startTime : null,
      };
    });
    return {
      lines,
      isTimestamped: true,
      plainText: lines.map((l) => l.content).join("\n"),
      title,
      artist,
    };
  }

  const lines: ParsedLyricLine[] = plainEntries.map((content, idx) => ({
    lineNumber: idx + 1,
    content,
    startTime: null,
    endTime: null,
  }));

  return {
    lines,
    isTimestamped: false,
    plainText: lines.map((l) => l.content).join("\n"),
    title,
    artist,
  };
}

export function findActiveLineIndex(
  lines: ParsedLyricLine[],
  currentTimeSeconds: number,
): number {
  if (lines.length === 0) return -1;
  let activeIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const start = lines[i].startTime;
    if (start !== null && start <= currentTimeSeconds + 0.15) {
      activeIdx = i;
    }
  }
  return activeIdx;
}

export function formatTimestamp(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0)
    return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}
