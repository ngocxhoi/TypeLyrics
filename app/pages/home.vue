<script setup lang="ts">
useSeoMeta({
  title: "Home",
});

interface RecentSongItem {
  id: number;
  youtubeVideoId: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  duration: number;
}

const urlInput = ref<string>("");
const urlError = ref<string | null>(null);
const resolving = ref<boolean>(false);
const recentSongs = ref<RecentSongItem[]>([]);
let active = true;

const { page, activeSong } = storeToRefs(useAppStore());

const handleResolveUrl = async () => {
  urlError.value = null;

  const parsed = parseYouTubeUrl(urlInput.value);
  if (!parsed) {
    urlError.value =
      "Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/embed/...).";
    return;
  }

  resolving.value = true;
  try {
    const resp = await $fetch("/api/youtube/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: urlInput.value.trim() }),
      parseResponse: JSON.parse,
    });

    const data = resp as {
      error?: string;
      song?: {
        id: number;
        youtubeVideoId: string;
        title: string;
        artist: string;
        thumbnailUrl: string;
        duration: number;
      };
      lyrics?: {
        id: number;
        content: string;
        isTimestamped: boolean;
        source: string;
      } | null;
      lines?: Array<{
        lineNumber: number;
        content: string;
        startTime: number | null;
        endTime: number | null;
      }>;
    };

    if (!resp || !data.song) {
      urlError.value = data.error || "Could not load that YouTube video.";
      return;
    }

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
  } catch (error) {
    urlError.value =
      "Network error while resolving YouTube URL. Please try again.";
  } finally {
    resolving.value = false;
  }
};

const launchCuratedTrack = async (track: CuratedTrack) => {
  urlError.value = null;
  // Load immediately from curated data so navigation is zero-latency, then hydrate DB ID
  const initialSong: ActiveSongData = {
    id: null,
    curatedSlug: track.id,
    youtubeVideoId: track.youtubeVideoId,
    title: track.title,
    artist: track.artist,
    thumbnailUrl: track.coverImage,
    duration: track.duration,
    lyricsId: null,
    rawLyrics: track.rawLrc,
    lines: track.lines,
    isTimestamped: track.isTimestamped,
    source: "curated",
  };
  activeSong.value = initialSong;
  page.value = "practice";

  try {
    const resp = await $fetch(`/api/songs/${encodeURIComponent(track.id)}`);
    if (resp) {
      const data = JSON.parse(resp) as {
        song?: { id: number };
        lyrics?: {
          id: number;
          content: string;
          isTimestamped: boolean;
          source: string;
        } | null;
        lines?: Array<{
          lineNumber: number;
          content: string;
          startTime: number | null;
          endTime: number | null;
        }>;
      };
      if (data.song) {
        activeSong.value = {
          ...initialSong,
          id: data.song.id,
          lyricsId: data.lyrics?.id ?? null,
          rawLyrics: data.lyrics?.content ?? initialSong.rawLyrics,
          lines:
            data.lines && data.lines.length > 0
              ? data.lines
              : initialSong.lines,
          isTimestamped:
            data.lyrics?.isTimestamped ?? initialSong.isTimestamped,
        };
      }
    }
  } catch {
    // Keep local curated track active
  }
};

const handleLoadRecent = async (song: RecentSongItem) => {
  resolving.value = true;
  urlError.value = null;

  try {
    const resp = await $fetch(`/api/songs/${song.id}`);
    if (!resp) {
      urlError.value = "Could not load this song.";
    }
    const data = JSON.parse(resp) as {
      song: RecentSongItem;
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
  } catch {
    urlError.value = "Failed to open song.";
  } finally {
    resolving.value = false;
  }
};

onUnmounted(() => (active = false));

onMounted(() => {
  $fetch("/api/songs")
    .then((data) =>
      data ? (JSON.parse(data) as { recent?: RecentSongItem[] }) : null,
    )
    .then((data) => {
      if (active && data) {
        recentSongs.value = data.recent ?? [];
      }
    })
    .catch((err) => {});
});
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6 sm:py-14">
    <!-- Hero Split -->
    <section class="grid gap-10 lg:grid-cols-12 lg:items-stretch">
      <div class="flex flex-col justify-between space-y-6 lg:col-span-7">
        <div class="space-y-4">
          <p class="text-xs font-semibold tracking-wider text-[#E2B714]">
            Synchronized Music Typing Studio
          </p>
          <h1
            class="font-display text-4xl font-bold tracking-tight text-[#D1D0C5] sm:text-5xl text-balance"
          >
            Practice typing speed in rhythm with the songs you love.
          </h1>
          <p class="max-w-xl text-base leading-relaxed text-[#646669]">
            Paste any YouTube music link, pair it with synced LRC or manual
            lyrics, and track real-time WPM, accuracy, and timing across five
            focused practice modes.
          </p>
        </div>

        <form @submit.prevent="handleResolveUrl" class="space-y-3">
          <label
            htmlFor="youtube-url-input"
            class="block text-xs font-medium text-[#D1D0C5]"
          >
            YouTube Video URL
          </label>
          <div class="flex flex-col gap-3 sm:flex-row">
            <div class="relative flex-1">
              <Icon
                name="lucide:link-2"
                class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#646669]"
                aria-hidden="true"
              />
              <input
                id="youtube-url-input"
                type="url"
                v-model="urlInput"
                placeholder="https://www.youtube.com/watch?v=jfKfPfyJRdk"
                :class="`h-12 w-full rounded-xl border border-(--lt-border) bg-(--lt-surface) pl-10 pr-4 font-mono text-sm text-[#D1D0C5] placeholder:text-[#646669] focus:border-[#E2B714] focus:outline-none`"
              />
            </div>
            <button
              type="submit"
              :disabled="resolving"
              class="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#E2B714] px-6 text-sm font-semibold text-[#111318] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <span>{{
                resolving ? "Loading Track..." : "Start Practicing"
              }}</span>
              <Icon
                name="lucide:arrow-right"
                class="h-4 w-4"
                aria-hidden="true"
              />
            </button>
          </div>

          <p
            v-if="urlError"
            role="alert"
            class="text-xs font-medium text-[#CA4754]"
          >
            {{ urlError }}
          </p>
          <div
            v-else
            class="flex flex-wrap items-center gap-3 text-xs text-[#646669]"
          >
            <span>Supports watch, youtu.be, and embed links</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              @click="urlInput = 'https://www.youtube.com/watch?v=jfKfPfyJRdk'"
              class="text-[#D1D0C5] underline decoration-[#646669] underline-offset-4 hover:text-[#E2B714]"
            >
              Try sample link
            </button>
          </div>
        </form>
      </div>

      <div class="lg:col-span-5">
        <div
          class="relative h-full min-h-65 overflow-hidden rounded-xl border border-(--lt-border) bg-(--lt-surface)"
        >
          <img
            src="~/assets/images/hero_lyrictype_studio_1796878813299.jpg"
            alt="Custom dark mechanical keyboard with warm amber accent keycaps beside studio headphones"
            referrerPolicy="no-referrer"
            class="h-full w-full object-cover"
          />
          <div
            class="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#111318]/90 via-[#111318]/45 to-transparent p-5"
          >
            <p class="text-xs font-medium text-[#D1D0C5]">
              5 Practice Modes · Real-Time WPM &amp; LRC Timestamp Sync
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Popular Typing Challenges  -->
    <section class="space-y-6">
      <div
        class="flex items-end justify-between gap-4 border-b border-(--lt-border) pb-4"
      >
        <div>
          <h2 class="font-display text-2xl font-semibold text-[#D1D0C5]">
            Popular Typing Challenges
          </h2>
          <p class="mt-1 text-sm text-[#646669]">
            Pre-synced English and Vietnamese tracks ready for instant practice.
          </p>
        </div>
      </div>

      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          v-for="track in CURATED_TRACKS"
          :key="track.id"
          type="button"
          @click="launchCuratedTrack(track)"
          class="group flex flex-col overflow-hidden rounded-xl border border-(--lt-border) bg-(--lt-surface) text-left transition-colors hover:border-[#E2B714]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
        >
          <div
            class="relative aspect-square w-full overflow-hidden bg-[#0B0D11]"
          >
            <img
              :src="track.coverImage"
              :alt="track.title + 'album cover'"
              referrerPolicy="no-referrer"
              class="h-full w-full scale-[1.06] object-cover transition-transform duration-300 group-hover:scale-[1.1]"
            />
            <div
              class="absolute inset-0 bg-linear-to-t from-[#111318]/80 via-transparent to-transparent"
            />
            <span
              class="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E2B714] text-[#111318] shadow-lg transition-transform group-hover:scale-105"
            >
              <Icon
                name="lucide:play"
                class="h-4 w-4 ml-0.5"
                aria-hidden="true"
              />
            </span>
          </div>

          <div class="flex flex-1 flex-col justify-between p-4">
            <div>
              <h3
                class="font-display text-base font-semibold text-[#D1D0C5] group-hover:text-[#E2B714] transition-colors"
              >
                {{ track.title }}
              </h3>
              <p class="mt-0.5 text-sm text-[#646669]">{{ track.artist }}</p>
            </div>

            <div
              class="mt-4 flex items-center gap-2 text-xs text-[#646669] font-mono tabular-nums"
            >
              <span>{{ track.difficulty }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ track.language.toUpperCase() }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ formatDuration(track.duration) }}</span>
            </div>
          </div>
        </button>
      </div>
    </section>

    <!-- Recent Songs from Cloud SQL -->
    <section v-if="recentSongs.length > 0" class="space-y-5">
      <div
        class="flex items-center justify-between border-b border-(--lt-border) pb-3"
      >
        <h2 class="font-display text-xl font-semibold text-[#D1D0C5]">
          Recent Tracks
        </h2>
        <span class="text-xs text-[#646669]">Saved in library</span>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="song in recentSongs.slice(0, 6)"
          :key="song.id"
          type="button"
          @click="handleLoadRecent(song)"
          class="flex items-center gap-3.5 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-3 text-left transition-colors hover:border-[#E2B714]/50"
        >
          <div
            class="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#0B0D11]"
          >
            <img
              v-if="song.thumbnailUrl"
              :src="song.thumbnailUrl"
              :alt="song.title"
              referrerPolicy="no-referrer"
              class="h-full w-full object-cover"
            />
            <div
              v-else
              class="flex h-full w-full items-center justify-center text-[#646669]"
            >
              <Icon name="lucide:music-3" class="h-5 w-5" />
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-[#D1D0C5]">
              {{ song.title }}
            </p>
            <div class="mt-0.5 flex items-center gap-2 text-xs text-[#646669]">
              <span class="truncate">{{ song.artist }}</span>
              <template v-if="song.duration > 0">
                <span aria-hidden="true">·</span>
                <span
                  class="inline-flex items-center gap-1 font-mono tabular-nums"
                >
                  <Icon
                    name="lucide:clock"
                    class="h-3 w-3"
                    aria-hidden="true"
                  />
                  {{ formatDuration(song.duration) }}
                </span>
              </template>
            </div>
          </div>
        </button>
      </div>
    </section>
  </main>
</template>
