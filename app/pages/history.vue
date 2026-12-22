<script setup lang="ts">
interface HistorySessionRow {
  id: number | string;
  songId: number | null;
  youtubeVideoId: string;
  songTitle: string;
  songArtist: string;
  thumbnailUrl: string;
  typingMode: string;
  duration: number;
  wpm: number;
  rawWpm: number;
  maxWpm: number;
  accuracy: number;
  completionPct: number;
  completedAt: string;
}

const appStore = useAppStore();
const { activeSong, page, user, guestHistory } = storeToRefs(appStore);

const cloudSessions = ref<HistorySessionRow[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const searchQuery = ref("");
const modeFilter = ref<string>("all");
const sortBy = ref<"date" | "wpm" | "accuracy">("date");

let active = true;

onUnmounted(() => {
  active = false;
});

onMounted(() => {
  if (!user.value) return;

  active = true;
  loading.value = true;
  error.value = null;

  $fetch("/api/sessions")
    .then((data) =>
      data ? (JSON.parse(data) as { sessions: HistorySessionRow[] }) : null,
    )
    .then((data) => {
      if (active && data) {
        cloudSessions.value = data.sessions ?? [];
      }
    })
    .catch((err) => {
      if (active)
        error.value =
          err instanceof Error ? err.message : "Unable to fetch history.";
    })
    .finally(() => {
      if (active) {
        loading.value = false;
      }
    });
});

watch(user, (val) => {
  if (!val) return;

  active = true;
  loading.value = true;
  error.value = null;

  $fetch("/api/sessions")
    .then((data) =>
      data ? (JSON.parse(data) as { sessions: HistorySessionRow[] }) : null,
    )
    .then((data) => {
      if (active && data) {
        cloudSessions.value = data.sessions ?? [];
      }
    })
    .catch((err) => {
      if (active)
        error.value =
          err instanceof Error ? err.message : "Unable to fetch history.";
    })
    .finally(() => {
      if (active) {
        loading.value = false;
      }
    });
});

const rawRows = computed(() => {
  if (user.value) return cloudSessions.value;
  return guestHistory.value.map((g, idx) => ({
    id: g.id ?? `guest-${idx}`,
    songId: g.songId,
    youtubeVideoId: g.youtubeVideoId,
    songTitle: g.songTitle,
    songArtist: g.songArtist,
    thumbnailUrl: g.thumbnailUrl,
    typingMode: g.typingMode,
    duration: g.duration,
    wpm: g.wpm,
    rawWpm: g.rawWpm,
    maxWpm: g.maxWpm,
    accuracy: g.accuracy,
    completionPct: g.completionPct,
    completedAt: g.completedAt,
  }));
});

const filtered = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return rawRows.value
    .filter((r) => {
      if (modeFilter.value !== "all" && r.typingMode !== modeFilter.value)
        return false;
      if (!q) return true;
      return (
        r.songTitle.toLowerCase().includes(q) ||
        r.songArtist.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy.value === "wpm") return b.wpm - a.wpm;
      if (sortBy.value === "accuracy") return b.accuracy - a.accuracy;
      return (
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
    });
});

const handlePracticeAgain = async (row: HistorySessionRow) => {
  const target = row.songId ?? row.youtubeVideoId;
  try {
    const resp = await $fetch(
      `/api/songs/${encodeURIComponent(String(target))}`,
    );
    if (resp) {
      const data = JSON.parse(resp) as {
        song: {
          id: number;
          youtubeVideoId: string;
          title: string;
          artist: string;
          thumbnailUrl: string;
          duration: number;
        };
        lyrics: {
          id: number;
          content: string;
          isTimestamped: boolean;
          source: string;
        } | null;
        lines: Array<{
          lineNumber: number;
          content: string;
          startTime: number | null;
          endTime: number | null;
        }>;
      };
      activeSong.value = {
        id: data.song.id,
        youtubeVideoId: data.song.youtubeVideoId,
        title: data.song.title,
        artist: data.song.artist,
        thumbnailUrl: data.song.thumbnailUrl,
        duration: data.song.duration,
        lyricsId: data.lyrics?.id ?? null,
        rawLyrics: data.lyrics?.content ?? "",
        lines: data.lines ?? [],
        isTimestamped: data.lyrics?.isTimestamped ?? false,
        source: data.lyrics?.source ?? "manual",
      };
      page.value = "practice";
      return;
    }
  } catch {
    // Fallback to home
  }
  page.value = "home";
};
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
    <div
      class="flex flex-wrap items-end justify-between gap-4 border-b border-(--lt-border) pb-5"
    >
      <div>
        <h1 class="font-display text-3xl font-bold text-[#D1D0C5]">
          Typing History
        </h1>
        <p class="mt-1 text-sm text-[#646669]">
          {{
            user
              ? "Synced sessions stored in your account."
              : "Guest mode stores sessions locally in this browser. Sign in to sync across devices."
          }}
        </p>
      </div>
      <span class="font-mono text-xs tabular-nums text-[#646669]">
        {{ filtered.length }}
        {{ filtered.length === 1 ? "session" : "sessions" }}
      </span>
    </div>

    <!-- {/* Filter & Search Bar */} -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="relative min-w-55 flex-1 max-w-sm">
        <Icon
          name="lucide:search"
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#646669]"
          aria-hidden="true"
        />
        <input
          type="text"
          aria-label="Search sessions by song or artist"
          v-model="searchQuery"
          placeholder="Filter by song or artist..."
          class="h-10 w-full rounded-lg border border-(--lt-border) bg-(--lt-surface) pl-9 pr-3 text-sm text-[#D1D0C5] placeholder:text-[#646669] focus:border-[#E2B714] focus:outline-none"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div
          class="flex items-center gap-1 rounded-lg border border-(--lt-border) bg-(--lt-surface) p-1"
        >
          <button
            v-for="m in ['all', 'full', 'line', 'timed', 'random', 'listening']"
            :key="m"
            type="button"
            @click="modeFilter = m"
            :class="[
              `rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap`,
              modeFilter === m
                ? 'bg-[#E2B714] text-[#111318]'
                : 'text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            {{ m }}
          </button>
        </div>

        <div
          class="inline-flex items-center gap-1.5 rounded-lg border border-(--lt-border) bg-(--lt-surface) px-3 py-1.5 text-xs"
        >
          <Icon
            name="lucide:arrow-up-down"
            class="h-3.5 w-3.5 text-[#646669]"
            aria-hidden="true"
          />
          <label htmlFor="history-sort" class="sr-only"> Sort sessions </label>
          <select
            id="history-sort"
            v-model="sortBy"
            class="bg-transparent text-[#D1D0C5] focus:outline-none"
          >
            <option value="date" class="bg-[#191D24]">Newest</option>
            <option value="wpm" class="bg-[#191D24]">Highest WPM</option>
            <option value="accuracy" class="bg-[#191D24]">Best Accuracy</option>
          </select>
        </div>
      </div>
    </div>

    <div
      v-if="error"
      role="alert"
      class="rounded-lg border border-[#CA4754]/40 bg-[#CA4754]/10 p-4 text-sm text-[#CA4754]"
    >
      {{ error }}
    </div>

    <div v-if="loading" class="space-y-3">
      <div
        v-for="n in [1, 2, 3]"
        key="{n}"
        class="h-16 animate-pulse rounded-xl border border-(--lt-border) bg-(--lt-surface)"
      />
    </div>
    <div
      v-else-if="filtered.length === 0"
      class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-12 text-center"
    >
      <p class="text-base font-medium text-[#D1D0C5]">
        No matching sessions found
      </p>
      <p class="mt-1 text-sm text-[#646669]">
        Finish a typing session on any track to record your speed and accuracy
        progress.
      </p>
      <button
        type="button"
        @click="page = 'home'"
        class="mt-5 rounded-xl bg-[#E2B714] px-5 py-2.5 text-sm font-semibold text-[#111318]"
      >
        Start Practicing
      </button>
    </div>
    <div
      v-else
      class="overflow-x-auto rounded-xl border border-(--lt-border) bg-(--lt-surface)"
    >
      <table class="w-full border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-(--lt-border) text-xs text-[#646669]">
            <th class="px-4 py-3 font-medium">Track</th>
            <th class="px-4 py-3 font-medium">Mode</th>
            <th class="px-4 py-3 font-medium text-right">WPM</th>
            <th class="px-4 py-3 font-medium text-right">Accuracy</th>
            <th class="px-4 py-3 font-medium text-right">Duration</th>
            <th class="px-4 py-3 font-medium text-right">Date</th>
            <th class="px-4 py-3 font-medium text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-(--lt-border)">
          <tr v-for="row in filtered" key="{row.id}" class="hover:bg-white/2">
            <td class="px-4 py-3">
              <p class="font-medium text-[#D1D0C5]">{{ row.songTitle }}</p>
              <p class="text-xs text-[#646669]">{{ row.songArtist }}</p>
            </td>
            <td class="px-4 py-3 capitalize text-xs text-[#646669]">
              {{ row.typingMode }}
            </td>
            <td
              class="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#E2B714]"
            >
              {{ row.wpm }}
            </td>
            <td
              class="px-4 py-3 text-right font-mono tabular-nums text-[#A3BE8C]"
            >
              {{ row.accuracy }}%
            </td>
            <td
              class="px-4 py-3 text-right font-mono tabular-nums text-[#D1D0C5]"
            >
              {{ formatDuration(row.duration) }}
            </td>
            <td
              class="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#646669]"
            >
              {{ new Date(row.completedAt).toLocaleDateString() }}
            </td>
            <td class="px-4 py-3 text-right">
              <button
                type="button"
                @click="handlePracticeAgain(row)"
                :aria-label="`Retry ${row.songTitle}`"
                class="inline-flex items-center gap-1 rounded-lg border border-(--lt-border) px-3 py-1.5 text-xs font-medium text-[#D1D0C5] hover:border-[#E2B714]/50 hover:text-[#E2B714]"
              >
                <Icon name="lucide:play" class="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </main>
</template>

<style lang="scss" scoped></style>
