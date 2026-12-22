<script setup lang="ts">
const props = defineProps<{
  songId: number | null;
  youtubeVideoId: string;
  songTitle: string;
  songArtist: string;
  thumbnailUrl: string;
  lyricsId: number | null;
  lines: ParsedLyricLine[];
  activePlaybackLineIndex?: number;
  youtubeSyncEnabled: boolean;
}>();

const emits = defineEmits<{
  (e: "onComplete", sumary: SessionResultSummary): void;
  (e: "onRequestEditLyrics"): void;
  (e: "onSeekToTimestamp", seconds: number): void;
  (
    e: "onSessionProgress",
    info: {
      activeLineIndex: number;
      status: TypingSessionState["status"];
      mode: TypingMode;
    },
  ): void;
}>();

const MODE_LABELS: Array<{ id: TypingMode; label: string }> = [
  { id: "full", label: "Full Lyrics" },
  { id: "line", label: "Line by Line" },
  { id: "timed", label: "Timed" },
  { id: "random", label: "Random" },
  { id: "listening", label: "Listening" },
];

const TIMED_OPTIONS = [15, 30, 60, 120];

const { lines, songId, youtubeVideoId, songTitle, songArtist, thumbnailUrl } =
  toRefs(props);

const { settings } = storeToRefs(useAppStore());
const mode = ref<TypingMode>(settings.value.typingMode);
const timedLimit = ref<number>(60);
const session = ref<TypingSessionState>(
  createTypingSession(lines.value, settings.value.typingMode, 60),
);

const tickNow = ref<number>(Date.now());
const isFocused = ref(false);

const inputRef = ref<HTMLInputElement | null>(null);
const lyricsContainerRef = ref<HTMLDivElement | null>(null);
const activeLineElRef = ref<HTMLDivElement | null>(null);
const isComposingRef = ref(false);
const completedEmittedRef = ref(false);

const metrics = computed(() => computeMetrics(session.value, tickNow.value));

const focusInput = () => inputRef.value!.focus();

const handleRestart = () => {
  completedEmittedRef.value = false;
  session.value = createTypingSession(
    lines.value,
    mode.value,
    timedLimit.value,
  );
  tickNow.value = Date.now();
  focusInput();
};

const handleTogglePause = () => {
  const now = Date.now();
  tickNow.value = now;
  session.value =
    session.value.status === "paused"
      ? resumeSession(session.value, now)
      : pauseSession(session.value, now);
  if (session.value.status === "paused") {
    focusInput();
  }
};

const handleFinishEarly = () => {
  const now = Date.now();
  tickNow.value = now;
  session.value = completeSession(session.value, now);
};

const processTextChars = (text: string) => {
  if (!text) {
    console.error("No text was provide!");
  }
  const now = Date.now();
  tickNow.value = now;

  let next = session.value;
  for (const ch of Array.from(text)) {
    const prevErrors = next.incorrectKeystrokes;
    next = processCharacterInput(next, ch, now);
    if (settings.value.soundEnabled) {
      playKeyClick(next.incorrectKeystrokes > prevErrors);
    }
  }
  session.value = next;
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key === "Escape") {
    handleTogglePause();
    return;
  }

  if (session.value.status === "paused" || session.value.status === "completed")
    return;

  if (e.key === "Backspace") {
    session.value = processBackspace(session.value);
    if (settings.value.soundEnabled) playKeyClick(false);
    return;
  }

  if (e.key === "Enter") {
    console.log("Data: ", (inputRef.value as HTMLInputElement).value);
    processTextChars("\n");
  }
};

const handleInput = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const val = target.value;

  if (!val) return;

  processTextChars(val);

  // Reset input để nhận ký tự tiếp theo
  target.value = "";
};

const handleCompositionEnd = (e: CompositionEvent) => {
  isComposingRef.value = false;
  const val = (inputRef.value as HTMLInputElement).value;
  if (val) {
    processTextChars(val);
  }
  if (inputRef.value) {
    inputRef.value.value = "";
  }
};

const fontSizeClass = computed(() =>
  settings.value.fontSize === "xl"
    ? "text-2xl sm:text-3xl leading-[1.7]"
    : settings.value.fontSize === "md"
      ? "text-lg sm:text-xl leading-[1.65]"
      : "text-xl sm:text-2xl leading-[1.65]",
);

const remainingSeconds = computed(() =>
  mode.value === "timed"
    ? Math.max(0, timedLimit.value - Math.floor(metrics.value.elapsedMs / 1000))
    : null,
);

const visibleLineIndices = computed(() =>
  mode.value === "line" || mode.value === "listening"
    ? [session.value.activeLineIndex]
    : session.value.lines.map((_, idx) => idx),
);

// Reset session whenever lines, mode, or timedLimit changes
watch([lines, mode, timedLimit], ([nLines, nMode, nTimeLimit]) => {
  completedEmittedRef.value = false;
  session.value = createTypingSession(nLines, nMode, nTimeLimit);
  tickNow.value = Date.now();
});

// 250ms timer for elapsed clock & timed mode countdown
watch(
  () => session.value.status,
  () => {
    if (session.value.status !== "active") return;
    const id = window.setInterval(() => {
      const now = Date.now();
      tickNow.value = now;
      session.value = tickTimedSession(session.value, now);
    });
  },
);

// Auto-scroll active line inside the lyrics container only (avoid shifting outer page viewport)
watch(
  [() => session.value.activeLineIndex, () => settings.value.autoScroll],
  () => {
    if (!settings.value.autoScroll) return;
    const container = lyricsContainerRef.value;
    const el = activeLineElRef.value;
    if (!container || !el) return;
    const targetTop = Math.max(
      0,
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2,
    );
    container.scrollTo({ top: targetTop, behavior: "smooth" });
  },
);

// Notify parent of active sheet / line progress for YouTube step-sync gating
watch(
  [
    () => session.value.activeLineIndex,
    () => session.value.status,
    () => session.value.mode,
  ],
  ([activeLineIndex, status, mode]) => {
    emits("onSessionProgress", { activeLineIndex, status, mode });
  },
);

// Emit completion summary once when session reaches completed
watch(
  [session, songId, youtubeVideoId, songTitle, songArtist, thumbnailUrl],
  ([
    nSession,
    nSongId,
    nYoutubeVideoId,
    nSongTitle,
    nSongArtist,
    nThumbnailUrl,
  ]) => {
    if (nSession.status !== "completed" || completedEmittedRef.value) return;
    completedEmittedRef.value = true;
    const now = nSession.completedAtMs ?? Date.now();
    const metrics = computeMetrics(nSession, now);
    emits("onComplete", {
      songId: nSongId,
      youtubeVideoId: nYoutubeVideoId,
      songTitle: nSongTitle,
      songArtist: nSongArtist,
      thumbnailUrl: nThumbnailUrl,
      typingMode: nSession.mode,
      duration: Math.max(1, Math.round(metrics.elapsedMs / 1000)),
      wpm: metrics.wpm,
      rawWpm: metrics.rawWpm,
      maxWpm: metrics.maxWpm,
      accuracy: metrics.accuracy,
      correctChars: metrics.correctChars,
      incorrectChars: metrics.incorrectChars,
      totalChars: metrics.totalChars,
      completionPct: metrics.completionPct,
      timeline: nSession.timeline,
      mistakes: nSession.mistakes,
      completedAt: new Date().toISOString(),
    });
  },
);
</script>

<template>
  <div
    v-if="lines.length === 0"
    class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-8 text-center"
  >
    <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
      No lyrics loaded for this track yet
    </h3>
    <p class="mx-auto mt-2 max-w-md text-sm text-[#646669]">
      Search for synced lyrics automatically or paste plain or LRC-timestamped
      lyrics to begin practicing.
    </p>
    <button
      type="button"
      @click="emits('onRequestEditLyrics')"
      class="mt-5 rounded-lg bg-[#E2B714] px-5 py-2.5 text-sm font-semibold text-[#111318] hover:opacity-90"
    >
      Add or Search Lyrics
    </button>
  </div>

  <div v-else class="space-y-4">
    <!-- {/* Mode & Timed Selector Bar */} -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--lt-border) bg-(--lt-surface) px-4 py-3"
    >
      <div
        class="flex flex-wrap items-center gap-1"
        role="tablist"
        aria-label="Typing modes"
      >
        <button
          v-for="m in MODE_LABELS"
          :key="m.id"
          type="button"
          role="tab"
          :aria-selected="mode === m.id"
          @click="mode = m.id"
          :class="[
            `rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0`,
            mode === m.id
              ? 'bg-[#E2B714] text-[#111318]'
              : 'text-[#646669] hover:text-[#D1D0C5]',
          ]"
        >
          {{ m.label }}
        </button>
      </div>

      <div
        v-if="mode === 'timed'"
        class="flex items-center gap-1.5"
        aria-label="Timed duration options"
      >
        <button
          v-for="sec in TIMED_OPTIONS"
          :key="sec"
          type="button"
          @click="timedLimit = sec"
          :class="[
            `rounded-md px-2.5 py-1 font-mono text-xs tabular-nums transition-colors`,
            timedLimit === sec
              ? 'bg-[#E2B714]/20 text-[#E2B714]'
              : 'text-[#646669] hover:text-[#D1D0C5]',
          ]"
        >
          {{ sec }}s
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-if="session.status === 'active' || session.status === 'paused'"
          type="button"
          @click="handleTogglePause"
          class="inline-flex items-center gap-1.5 rounded-lg border border-(--lt-border) px-3 py-1.5 text-xs font-medium text-[#D1D0C5] hover:border-[#E2B714]/50 whitespace-nowrap shrink-0"
        >
          <template v-if="session.status === 'paused'">
            <Icon
              name="lucide:play"
              class="h-3.5 w-3.5 text-[#E2B714]"
              aria-hidden="true"
            />
            <span>Resume</span>
          </template>
          <template v-else>
            <Icon name="lucide:pause" class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause</span>
          </template>
        </button>

        <button
          type="button"
          @click="handleRestart"
          class="inline-flex items-center gap-1.5 rounded-lg border border-(--lt-border) px-3 py-1.5 text-xs font-medium text-[#D1D0C5] hover:border-[#E2B714]/50 whitespace-nowrap shrink-0"
        >
          <Icon
            name="lucide:rotate-ccw"
            class="h-3.5 w-3.5"
            aria-hidden="true"
          />
          <span>Restart</span>
        </button>

        <button
          v-if="session.status === 'active' && session.totalKeystrokes > 0"
          type="button"
          @click="handleFinishEarly"
          class="inline-flex items-center gap-1.5 rounded-lg bg-[#E2B714]/15 px-3 py-1.5 text-xs font-semibold text-[#E2B714] hover:bg-[#E2B714]/25 whitespace-nowrap shrink-0"
        >
          <span>Finish</span>
        </button>
      </div>
    </div>

    <!-- {/* Live Statistics Strip */} -->
    <div
      data-testid="live-stats-bar"
      class="grid grid-cols-2 gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) px-5 py-3.5 sm:grid-cols-5"
    >
      <div>
        <span class="block text-xs text-[#646669]">WPM</span>
        <span class="font-mono text-2xl font-bold tabular-nums text-[#E2B714]">
          {{ metrics.wpm }}
        </span>
      </div>
      <div>
        <span class="block text-xs text-[#646669]">Raw WPM</span>
        <span
          class="font-mono text-2xl font-semibold tabular-nums text-[#D1D0C5]"
        >
          {{ metrics.rawWpm }}
        </span>
      </div>
      <div>
        <span class="block text-xs text-[#646669]">Accuracy</span>
        <span
          class="font-mono text-2xl font-semibold tabular-nums text-[#A3BE8C]"
        >
          {{ metrics.accuracy }}%
        </span>
      </div>
      <div>
        <span class="block text-xs text-[#646669]">
          {{ remainingSeconds !== null ? "Time Left" : "Progress" }}
        </span>
        <span
          class="font-mono text-2xl font-semibold tabular-nums text-[#D1D0C5]"
        >
          {{
            remainingSeconds !== null
              ? `${remainingSeconds}s`
              : `${metrics.completionPct}%`
          }}
        </span>
      </div>
      <div class="col-span-2 sm:col-span-1">
        <span class="block text-xs text-[#646669]">Mistakes / Time</span>
        <div
          class="flex items-baseline gap-2 font-mono text-sm tabular-nums text-[#D1D0C5] mt-1.5"
        >
          <span
            :class="session.incorrectKeystrokes > 0 ? 'text-[#CA4754]' : ''"
          >
            {{ session.incorrectKeystrokes }}
          </span>
          <span class="text-[#646669]">·</span>
          <span>{{
            formatDuration(Math.floor(metrics.elapsedMs / 1000))
          }}</span>
        </div>
      </div>
    </div>

    <!-- {/* Interactive Typing Surface */} -->
    <div
      @click="focusInput()"
      data-testid="typing-surface"
      :class="[
        `relative cursor-text rounded-xl border bg-(--lt-surface) p-6 sm:p-8 transition-colors`,
        isFocused ? 'border-[#E2B714]/60' : 'border-(--lt-border)',
      ]"
    >
      <input
        ref="inputRef"
        type="text"
        aria-label="Typing input"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck="false"
        @keydown="handleKeyDown"
        @input="handleInput"
        @compositionstart="isComposingRef = true"
        @compositionend="handleCompositionEnd"
        @focus="isFocused = true"
        @blur="isFocused = false"
        class="sr-only"
      />

      <div
        v-if="session.status === 'idle'"
        class="mb-4 flex items-center justify-between text-xs text-[#646669]"
      >
        <span>
          {{
            isFocused
              ? "Start typing the highlighted line below"
              : "Click here and start typing to begin"
          }}
        </span>
        <span class="font-mono tabular-nums">
          Line {{ session.activeLineIndex + 1 }} / {{ session.lines.length }}
        </span>
      </div>

      <div
        v-if="session.status === 'paused'"
        class="mb-5 flex items-center justify-between rounded-lg border border-[#E2B714]/40 bg-[#E2B714]/10 px-4 py-2.5 text-xs text-[#E2B714]"
      >
        <span>Session paused — timer is stopped.</span>
        <button
          type="button"
          @click.stop="handleTogglePause()"
          class="font-semibold underline underline-offset-4"
        >
          Resume typing
        </button>
      </div>

      <div
        v-if="mode === 'listening'"
        class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-(--lt-border) bg-(--lt-bg) px-4 py-3"
      >
        <div class="text-xs text-[#D1D0C5]">
          Listening Mode: listen to the current segment and type what you hear.
        </div>
        <div class="flex items-center gap-2">
          <button
            v-if="session.lines[session.activeLineIndex]?.startTime !== null"
            type="button"
            @click.stop="
              () => {
                const t = session.lines[session.activeLineIndex]?.startTime;
                if (t !== null && t !== undefined)
                  emits('onSeekToTimestamp', t);
                focusInput();
              }
            "
            class="rounded-md border border-(--lt-border) px-3 py-1 text-xs font-medium text-[#D1D0C5] hover:border-[#E2B714]/50"
          >
            Replay Line Audio
          </button>
          <button
            type="button"
            @click.stop="
              (e) => {
                session = revealListeningLine(session);
                focusInput();
              }
            "
            class="inline-flex items-center gap-1.5 rounded-md bg-[#E2B714]/15 px-3 py-1 text-xs font-semibold text-[#E2B714]"
          >
            <Icon name="lucide:eye" class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{
              session.listeningRevealed ? "Revealed" : "Reveal Lyric"
            }}</span>
          </button>
        </div>
      </div>

      <div
        ref="lyricsContainerRef"
        :class="`relative max-h-85 space-y-3 overflow-y-auto pr-2 font-mono ${fontSizeClass} select-none`"
      >
        <div v-for="lineIdx in visibleLineIndices">
          <div
            v-if="session.lines[lineIdx]"
            :key="`${session.lines[lineIdx].lineNumber}-${lineIdx}`"
            :ref="
              (el) => {
                if (lineIdx === session.activeLineIndex) {
                  activeLineElRef = el as HTMLDivElement;
                }
              }
            "
            :data-active-line="
              lineIdx === session.activeLineIndex ? 'true' : 'false'
            "
            :class="[
              `rounded-lg px-3 py-2 transition-colors`,
              lineIdx === session.activeLineIndex
                ? 'bg-white/4'
                : youtubeSyncEnabled && lineIdx === activePlaybackLineIndex
                  ? 'bg-[#E2B714]/5'
                  : 'opacity-70',
            ]"
          >
            <div class="flex flex-wrap items-baseline gap-y-1">
              <span
                v-for="(token, tIdx) in generateTokenFromLine(
                  session.lines[lineIdx].text,
                )"
                :key="tIdx"
                :class="[
                  token.isSpace ? 'inline' : 'inline-flex whitespace-nowrap',
                ]"
              >
                <span
                  v-for="(ch, offset) in token.chars"
                  :key="token.startIdx + offset"
                  :class="[
                    `whitespace-pre`,
                    ((session.lineStatuses[lineIdx] ?? [])[
                      token.startIdx + offset
                    ] ?? 'pending') === 'correct'
                      ? 'text-[#A3BE8C]'
                      : ((session.lineStatuses[lineIdx] ?? [])[
                            token.startIdx + offset
                          ] ?? 'pending') === 'incorrect'
                        ? 'text-[#CA4754] underline decoration-[#CA4754] decoration-2 underline-offset-4 bg-[#CA4754]/10 rounded-xs'
                        : 'text-[#646669]',

                    lineIdx === session.activeLineIndex &&
                    token.startIdx + offset === session.cursorIndex
                      ? settings.caretStyle === 'block'
                        ? 'bg-[#E2B714] text-[#111318] rounded-xs'
                        : settings.caretStyle === 'underline'
                          ? 'border-b-2 border-[#E2B714]'
                          : 'relative before:absolute before:-left-px before:top-1 before:bottom-1 before:w-0.5 before:bg-[#E2B714] lt-caret-blink'
                      : '',
                  ]"
                >
                  {{
                    mode === "listening" &&
                    lineIdx === session.activeLineIndex &&
                    !session.listeningRevealed &&
                    ((session.lineStatuses[lineIdx] ?? [])[
                      token.startIdx + offset
                    ] ?? "pending") === "pending" &&
                    ch !== " "
                      ? "•"
                      : mode === "listening" &&
                          lineIdx === session.activeLineIndex &&
                          !session.listeningRevealed &&
                          ((session.lineStatuses[lineIdx] ?? [])[
                            token.startIdx + offset
                          ] ?? "pending") !== "pending"
                        ? (session.typedInLine[token.startIdx + offset] ?? ch)
                        : ch
                  }}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-(--lt-border) pt-4 text-xs text-[#646669]"
      >
        <div class="flex items-center gap-4">
          <span class="inline-flex items-center gap-1.5">
            <Icon
              name="lucide:check-circle-2"
              class="h-3.5 w-3.5 text-[#A3BE8C]"
              aria-hidden="true"
            />
            <span>Correct ({{ metrics.correctChars }})</span>
          </span>
          <span class="inline-flex items-center gap-1.5">
            <Icon
              name="lucide:x-circle"
              class="h-3.5 w-3.5 text-[#CA4754]"
              aria-hidden="true"
            />
            <span>Incorrect ({{ metrics.incorrectChars }})</span>
          </span>
        </div>
        <span>Esc to pause · Backspace to correct</span>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped></style>
