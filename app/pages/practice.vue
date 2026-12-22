<script setup lang="ts">
useSeoMeta({
  title: "Practice",
});

const appStore = useAppStore();
const { activeSong, lastResult, page, user, settings, guestFavorites } =
  storeToRefs(appStore);
const { updateSettings, addGuestSession, toggleGuestFavorite } = appStore;

const playerRef = useTemplateRef<YouTubePlayerHandle | null>("ytplayer");
const playbackTime = ref(0);
const isVideoPlaying = ref(false);
const lyricsModalOpen = ref(false);
const isFavorited = ref(false);
const statusNotice = ref<string | null>(null);

const typingProgress = ref<{
  activeLineIndex: number;
  status: TypingSessionState["status"];
  mode: TypingMode;
}>({
  activeLineIndex: 0,
  status: "idle",
  mode: settings.value.typingMode,
});

const gateWaitingLineIndex = ref<number | null>(null);
const prevLineIndexRef = ref<number>(0);
const playbackTimeRef = ref<number>(0);
const isPlayingRef = ref<boolean>(false);
const gatePausedRef = ref<boolean>(false);
const itemRefs = ref<HTMLButtonElement | null>(null);

const handleToggleFavorite = async () => {
  if (!activeSong.value) return;
  if (!user.value || !activeSong.value.id) {
    const added = toggleGuestFavorite(activeSong.value);
    isFavorited.value = added;
    statusNotice.value = added
      ? "Saved to your local favorites."
      : "Removed from favorites.";
    return;
  }
  try {
    const resp = await $fetch(`/api/favorites/${activeSong.value.id}`, {
      method: "POST",
    });
    if (resp) {
      const data = JSON.parse(resp as string) as { favorited: boolean };
      isFavorited.value = data.favorited;
    }
  } catch {
    statusNotice.value = "Could not update favorites right now.";
  }
};

const stepGateActive = computed(() =>
  Boolean(
    activeSong.value?.isTimestamped &&
    settings.value.youtubeSyncEnabled &&
    settings.value.stepSyncEnabled &&
    typingProgress.value.mode !== "random",
  ),
);

const activePlaybackLineIndex = computed(() => {
  if (
    !activeSong.value ||
    !activeSong.value.isTimestamped ||
    !settings.value.youtubeSyncEnabled
  )
    return;
  return findActiveLineIndex(activeSong.value.lines, playbackTime.value);
});

const handlePlayStateChange = (playing: boolean) => {
  isPlayingRef.value = playing;
  isVideoPlaying.value = playing;
  if (playing) {
    gatePausedRef.value = false;
    gateWaitingLineIndex.value = null;
  }
};

const handleTimeUpdate = (seconds: number) => {
  playbackTimeRef.value = seconds;
  playbackTime.value = seconds;

  if (!activeSong.value || !stepGateActive) return;

  if (
    !gatePausedRef.value &&
    shouldPauseForSheetGate({
      enabled: stepGateActive.value,
      isPlaying: isPlayingRef.value,
      playbackTime: seconds,
      activeLineIndex: typingProgress.value.activeLineIndex,
      lines: activeSong.value.lines,
      sessionCompleted: typingProgress.value.status === "completed",
    })
  ) {
    gatePausedRef.value = true;
    isPlayingRef.value = false;
    isVideoPlaying.value = false;
    gateWaitingLineIndex.value = typingProgress.value.activeLineIndex;
    playerRef.value?.pause();
  }
};

const handleSessionProgress = (info: {
  activeLineIndex: number;
  status: TypingSessionState["status"];
  mode: TypingMode;
}) => {
  typingProgress.value = info;

  if (info.status === "idle") {
    prevLineIndexRef.value = 0;
    gatePausedRef.value = false;
    gateWaitingLineIndex.value = null;
    return;
  }

  if (!activeSong.value || !stepGateActive.value || info.mode === "random") {
    prevLineIndexRef.value = info.activeLineIndex;
    return;
  }

  const prevIdx = prevLineIndexRef.value;
  if (info.activeLineIndex > prevIdx) {
    const wasGatePaused = gatePausedRef.value;
    const action = getResumeActionOnSheetAdvance({
      enabled: true,
      nextLineIndex: info.activeLineIndex,
      lines: activeSong.value.lines,
      playbackTime: playbackTimeRef.value,
      isPlaying: isPlayingRef.value,
      wasGatePaused,
    });

    gatePausedRef.value = false;
    gateWaitingLineIndex.value = null;

    if (action.seekToSeconds !== null) {
      playbackTimeRef.value = action.seekToSeconds;
      playbackTime.value = action.seekToSeconds;
      playerRef.value?.seekTo(action.seekToSeconds);
    }
    if (action.shouldPlay) {
      isPlayingRef.value = true;
      isVideoPlaying.value = true;
      playerRef.value?.play();
    }
  }

  prevLineIndexRef.value = info.activeLineIndex;
};

const handleSessionComplete = async (summary: SessionResultSummary) => {
  lastResult.value = summary;
  if (user.value && summary.songId) {
    try {
      const resp = await $fetch("/api/sessions", {
        method: "POST",
        body: JSON.stringify({
          songId: summary.songId,
          lyricsId: activeSong.value?.lyricsId ?? null,
          typingMode: summary.typingMode,
          duration: summary.duration,
          wpm: summary.wpm,
          rawWpm: summary.rawWpm,
          maxWpm: summary.maxWpm,
          accuracy: summary.accuracy,
          correctChars: summary.correctChars,
          incorrectChars: summary.incorrectChars,
          totalChars: summary.totalChars,
          completionPct: summary.completionPct,
          wpmTimeline: summary.timeline,
        }),
      });
      if (!resp) {
        addGuestSession(summary);
      }
    } catch {
      addGuestSession(summary);
    }
  } else {
    addGuestSession(summary);
  }
  page.value = "results";
};

const handleReplayCurrentSheet = () => {
  if (!activeSong.value) return;
  const currentLine =
    activeSong.value.lines[typingProgress.value.activeLineIndex];
  if (!currentLine || currentLine.startTime === null) return;
  gatePausedRef.value = false;
  gateWaitingLineIndex.value = null;
  playbackTimeRef.value = currentLine.startTime;
  playbackTime.value = currentLine.startTime;
  playerRef.value?.seekTo(currentLine.startTime);
  playerRef.value?.play();
};

const handleSaveLyrics = async (rawContent: string, source: string) => {
  if (!activeSong.value) return;
  const parsed = parseLyrics(rawContent);
  if (parsed.lines.length === 0) {
    throw new Error("Lyrics cannot be empty.");
  }

  if (activeSong.value.id) {
    const resp = await $fetch(`/api/songs/${activeSong.value.id}/lyrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: rawContent,
        source,
        language: "en",
      }),
    });

    const data = JSON.parse(resp) as {
      error?: string;
      lyrics?: {
        id: number;
        content: string;
        isTimestamped: boolean;
        source: string;
      };
      lines?: Array<{
        lineNumber: number;
        content: string;
        startTime: number | null;
        endTime: number | null;
      }>;
    };
    if (!resp) {
      throw new Error(data.error || "Failed to save lyrics.");
    }
    activeSong.value = {
      ...activeSong.value,
      lyricsId: data.lyrics?.id ?? activeSong.value.lyricsId,
      rawLyrics: rawContent,
      lines: data.lines ?? parsed.lines,
      isTimestamped: data.lyrics?.isTimestamped ?? parsed.isTimestamped,
      source,
    };
    return;
  }

  activeSong.value = {
    ...activeSong.value,
    rawLyrics: rawContent,
    lines: parsed.lines,
    isTimestamped: parsed.isTimestamped,
    source,
  };
};

watch(itemRefs, async (val) => {
  await nextTick();
  val?.scrollIntoView({ behavior: "smooth", block: "start" });
});

watch(
  () => activeSong.value?.youtubeVideoId,
  () => {
    prevLineIndexRef.value = 0;
    gatePausedRef.value = false;
    gateWaitingLineIndex.value = null;
  },
);

watch(
  [activeSong, user, guestFavorites],
  ([nActiveSong, nUser, nGuestFavoties]) => {
    if (!nActiveSong) return;
    if (!nUser) {
      isFavorited.value = guestFavorites.value.some(
        (f: any) => f.youtubeVideoId === nActiveSong?.youtubeVideoId,
      );
      return;
    }
    if (!nActiveSong.id) return;
    fetch("/api/favorites")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { favorites?: Array<{ id: number }> } | null) => {
        if (data?.favorites) {
          isFavorited.value = data.favorites.some(
            (f) => f.id === activeSong.value?.id,
          );
        }
      })
      .catch(() => {});
  },
);

onMounted(() => {
  if (!activeSong.value) {
    page.value = "home";
  }
});
</script>

<template>
  <main v-if="activeSong" class="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <!-- Track Header Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-4 border-b border-(--lt-border) pb-5"
    >
      <div class="flex items-center gap-4 min-w-0">
        <button
          type="button"
          @click="page = 'home'"
          aria-label="Back to home"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-(--lt-border) bg-(--lt-surface) text-[#D1D0C5] hover:border-[#E2B714]/50"
        >
          <Icon name="lucide:arrow-right" class="h-4 w-4" />
        </button>
        <div v-if="activeSong" class="min-w-0">
          <h1 class="truncate font-display text-2xl font-bold text-[#D1D0C5]">
            {{ activeSong.title }}
          </h1>
          <div
            class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#646669]"
          >
            <span>{{ activeSong.artist }}</span>
            <span aria-hidden="true">·</span>
            <span>
              {{
                activeSong.isTimestamped
                  ? "Timestamped LRC Sync"
                  : "Plain Lyrics"
              }}
            </span>
            <span aria-hidden="true">·</span>
            <span>{{ activeSong.lines.length }} sheets</span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <template v-if="activeSong?.isTimestamped">
          <button
            type="button"
            @click="
              updateSettings({
                youtubeSyncEnabled: !settings.youtubeSyncEnabled,
              })
            "
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              settings.youtubeSyncEnabled
                ? 'border-[#E2B714]/50 bg-[#E2B714]/15 text-[#E2B714]'
                : 'border-(--lt-border) bg-(--lt-surface) text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            <Icon
              name="lucide:link-2"
              v-if="settings.youtubeSyncEnabled"
              class="h-3.5 w-3.5"
              aria-hidden="true"
            />
            <Icon
              name="lucide:unlink-2"
              v-else
              class="h-3.5 w-3.5"
              aria-hidden="true"
            />
            <span>{{
              settings.youtubeSyncEnabled ? "Sync On" : "Sync Off"
            }}</span>
          </button>

          <button
            v-if="settings.youtubeSyncEnabled"
            type="button"
            title="Pause audio at the end of the active sheet until you finish typing it"
            @click="
              () => {
                const next = !settings.stepSyncEnabled;
                updateSettings({ stepSyncEnabled: next });
                if (!next) {
                  gatePausedRef = false;
                  gateWaitingLineIndex = null;
                }
              }
            "
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              settings.stepSyncEnabled
                ? 'border-[#A3BE8C]/60 bg-[#A3BE8C]/15 text-[#A3BE8C]'
                : 'border(--lt-border) bg-(--lt-surface) text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            <Icon
              name="lucide:step-forward"
              class="h-3.5 w-3.5"
              aria-hidden="true"
            />
            <span>{{
              settings.stepSyncEnabled ? "Sheet Gate On" : "Sheet Gate Off"
            }}</span>
          </button>
        </template>

        <button
          type="button"
          @click="lyricsModalOpen = true"
          class="inline-flex items-center gap-1.5 rounded-lg border border-(--lt-border) bg-(--lt-surface) px-3.5 py-2 text-xs font-semibold text-[#D1D0C5] hover:border-[#E2B714]/50 whitespace-nowrap shrink-0"
        >
          <Icon name="lucide:edit-3" class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Edit Lyrics</span>
        </button>

        <button
          type="button"
          @click="handleToggleFavorite()"
          :aria-label="
            isFavorited ? 'Remove from favorites' : 'Save to favorites'
          "
          :class="[
            'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
            isFavorited
              ? 'border-[#CA4754]/60 bg-[#CA4754]/15 text-[#CA4754]'
              : 'border-(--lt-border) bg-(--lt-surface) text-[#D1D0C5] hover:border-[#CA4754]/50',
          ]"
        >
          <Icon
            name="lucide:heart"
            :class="['h-3.5 w-3.5', isFavorited ? 'fill-current' : '']"
            aria-hidden="true"
          />
          <span>{{ isFavorited ? "Saved" : "Favorite" }}</span>
        </button>
      </div>
    </div>

    <p v-if="statusNotice" role="status" class="text-xs text-[#E2B714]">
      {{ statusNotice }}
    </p>

    <!-- Workspace Grid: Player + Cue Sheet on Left, Typing Arena on Right -->
    <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div class="space-y-4 lg:col-span-5">
        <YouTubePlayer
          ref="ytplayer"
          v-if="activeSong"
          :videoId="activeSong.youtubeVideoId"
          :title="activeSong.title"
          :thumbnailUrl="activeSong.thumbnailUrl"
          @onTimeUpdate="handleTimeUpdate"
          @onPlayStateChange="handlePlayStateChange"
        />

        <!-- Sheet Gate Status Banner -->
        <div
          v-if="stepGateActive"
          data-testid="sheet-gate-banner"
          :class="[
            `flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs`,
            gateWaitingLineIndex !== null
              ? 'border-[#E2B714]/60 bg-[#E2B714]/15 text-[#E2B714]'
              : 'border-(--lt-border) bg-(--lt-surface) text-[#D1D0C5]',
          ]"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <Icon
              name="lucide:pause-circle"
              class="h-4 w-4 shrink-0 text-[#E2B714]"
              aria-hidden="true"
            />
            <span class="truncate">
              {{
                gateWaitingLineIndex !== null
                  ? `Paused at end of Sheet ${gateWaitingLineIndex + 1} — finish typing to play next`
                  : `Sheet Gate active on Sheet ${typingProgress.activeLineIndex + 1} of ${activeSong.lines.length}${isVideoPlaying ? " (playing)" : ""}`
              }}
            </span>
          </div>
          <button
            v-if="
              activeSong.lines[typingProgress.activeLineIndex]?.startTime !==
              null
            "
            type="button"
            @click="handleReplayCurrentSheet"
            class="inline-flex items-center gap-1 rounded-md border border-[#E2B714]/40 bg-[#111318]/60 px-2.5 py-1 text-xs font-semibold text-[#E2B714] hover:bg-[#E2B714]/20 whitespace-nowrap shrink-0"
          >
            <Icon name="lucide:rotate-ccw" class="h-3 w-3" aria-hidden="true" />
            <span>Replay Sheet</span>
          </button>
        </div>

        <button
          v-else
          type="submit"
          :disabled="lyricsModalOpen"
          @click="lyricsModalOpen = true"
          class="inline-flex h-12 items-center justify-center cursor-pointer gap-2 rounded-xl bg-[#E2B714] px-6 text-sm font-semibold text-[#111318] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <span>{{
            lyricsModalOpen ? "Loading lyrics..." : "Get Lyrics"
          }}</span>
          <Icon name="lucide:arrow-right" class="h-4 w-4" aria-hidden="true" />
        </button>

        <!-- {/* Timestamped Cue Sheet */} -->
        <div
          v-if="activeSong.lines.length > 0"
          class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4"
        >
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-xs font-semibold text-[#D1D0C5]">
              {{
                activeSong.isTimestamped
                  ? "Synced Cue Sheet (Click sheet to seek)"
                  : "Lyric Sheets"
              }}
            </h2>
            <span class="font-mono text-xs tabular-nums text-[#646669]">
              Sheet
              {{
                Math.min(
                  typingProgress.activeLineIndex + 1,
                  activeSong.lines.length,
                )
              }}
              /{{ " " }}
              {{ activeSong.lines.length }}
            </span>
          </div>
          <div class="max-h-56 space-y-1 overflow-y-auto pr-1">
            <button
              v-for="(line, idx) in activeSong.lines"
              :key="`${line.lineNumber}-${idx}`"
              type="button"
              :disabled="!(line.startTime !== null)"
              :ref="
                (el) => {
                  if (idx === typingProgress.activeLineIndex)
                    itemRefs = el as HTMLButtonElement;
                }
              "
              @click="
                () => {
                  if (line.startTime !== null) {
                    gatePausedRef = false;
                    gateWaitingLineIndex = null;
                    playerRef?.seekTo(line.startTime);
                  }
                }
              "
              :class="[
                `flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors`,
                typingProgress.mode !== 'random' &&
                idx === typingProgress.activeLineIndex
                  ? 'bg-[#E2B714]/20 text-[#E2B714]'
                  : idx === activePlaybackLineIndex
                    ? 'bg-white/6 text-[#D1D0C5]'
                    : line.startTime !== null
                      ? 'text-[#D1D0C5]/75 hover:bg-white/5'
                      : 'text-[#646669] cursor-default',
              ]"
            >
              <span class="shrink-0 font-mono tabular-nums text-[#646669]">
                {{ formatTimestamp(line.startTime) }}
              </span>
              <span class="flex-1 truncate">{{ line.content }}</span>
              <span
                v-if="
                  typingProgress.mode !== 'random' &&
                  idx === typingProgress.activeLineIndex
                "
                class="shrink-0 font-mono text-[10px] font-semibold text-[#E2B714]"
              >
                {{ gateWaitingLineIndex === idx ? "Waiting" : "Active" }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div class="lg:col-span-7">
        <PracticeTypingArena
          :songId="activeSong.id"
          :youtubeVideoId="activeSong.youtubeVideoId"
          :songTitle="activeSong.title"
          :songArtist="activeSong.artist"
          :thumbnailUrl="activeSong.thumbnailUrl"
          :lyricsId="activeSong.lyricsId"
          :lines="activeSong.lines"
          :activePlaybackLineIndex="activePlaybackLineIndex"
          :youtubeSyncEnabled="settings.youtubeSyncEnabled"
          @onComplete="handleSessionComplete"
          @onRequestEditLyrics="lyricsModalOpen = true"
          @onSeekToTimestamp="
            (sec) => {
              gatePausedRef = false;
              gateWaitingLineIndex = null;
              playerRef?.seekTo(sec);
              playerRef?.play();
            }
          "
          @onSessionProgress="handleSessionProgress"
        />
      </div>
    </div>

    <PracticeLyricsManagerModal
      v-if="lyricsModalOpen"
      @onClose="lyricsModalOpen = false"
      @onSaveLyrics="handleSaveLyrics"
      :isOpen="lyricsModalOpen"
      :songId="activeSong.id"
      :initialTitle="activeSong.title"
      :initialArtist="activeSong.artist"
      :initialLyrics="activeSong.rawLyrics"
    />
  </main>
</template>

<style lang="scss" scoped></style>
