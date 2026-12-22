<script setup lang="ts">
const MODE_DETAILS: Array<{
  id: TypingMode;
  label: string;
  summary: string;
}> = [
  {
    id: "full",
    label: "Full Lyrics",
    summary:
      "Type an entire song from opening verse to outro with live completion tracking.",
  },
  {
    id: "line",
    label: "Line by Line",
    summary:
      "Focus on one lyric line at a time and automatically advance as you complete it.",
  },
  {
    id: "timed",
    label: "Timed",
    summary:
      "Measure net WPM and accuracy inside 15s, 30s, 60s, or 120s sprints.",
  },
  {
    id: "random",
    label: "Random",
    summary:
      "Shuffle lyric lines to drill phrasing and punctuation without memorizing order.",
  },
  {
    id: "listening",
    label: "Listening",
    summary:
      "Hide the text, replay the audio segment, type what you hear, then reveal the line.",
  },
];

const DEMO_SHEETS = [
  { time: "00:02", text: "City lights blur through the midnight glass" },
  { time: "00:08", text: "Quiet keys click as the minutes pass" },
  { time: "00:15", text: "Warm vinyl crackle in the corner room" },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Choose any track",
    body: "Head to the Home workspace to paste a YouTube link or pick from pre-synced English and Vietnamese songs.",
  },
  {
    step: "02",
    title: "Pair synced lyrics",
    body: "Find timestamped lyrics through LRCLIB, paste plain text, or import custom LRC cues inside the editor.",
  },
  {
    step: "03",
    title: "Practice in rhythm",
    body: "Type along while Sheet Gate paces playback, then review WPM, accuracy, mistakes, and saved history.",
  },
];

const SPEC_ITEMS = [
  { value: "5", label: "Focused practice modes" },
  { value: "0.08s", label: "Sheet Gate pause buffer" },
  { value: "15–120s", label: "Timed challenge presets" },
  { value: "EN & VI", label: "Unicode & IME support" },
];

const { page, activeSong, settings } = storeToRefs(useAppStore());

const heroImgFailed = ref(false);
const demoSheetIndex = ref(0);
const demoWaiting = ref(true);
const selectedMode = ref<TypingMode>("full");

const launchSampleTrack = (preferredMode?: TypingMode) => {
  const track = CURATED_TRACKS[0];
  if (!track) {
    page.value = "home";
    return;
  }
  if (preferredMode) {
    settings.value = { ...settings.value, typingMode: preferredMode };
  }
  activeSong.value = {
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
  page.value = "practice";
};

const handleAdvanceDemo = () => {
  if (demoSheetIndex.value < DEMO_SHEETS.length - 1) {
    demoSheetIndex.value++;
    demoWaiting.value = false;
  } else {
    demoSheetIndex.value = 0;
    demoWaiting.value = true;
  }
};

const currentModeInfo = computed(
  () =>
    MODE_DETAILS.find((m) => m.id === selectedMode.value) ?? MODE_DETAILS[0],
);
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-24 px-4 py-12 sm:px-6 sm:py-20">
    <!-- {/* 1. Hero Section */} -->
    <section class="grid gap-12 lg:grid-cols-12 lg:items-stretch">
      <div class="flex flex-col justify-between space-y-8 lg:col-span-7">
        <div class="space-y-5">
          <p class="text-sm font-medium text-[#E2B714]">
            Music-synchronized typing trainer
          </p>
          <h1
            class="font-display text-[clamp(2.5rem,4.6vw,3.85rem)] font-bold leading-[1.06] tracking-tight text-[#D1D0C5] text-balance"
          >
            Learn to type faster, in time with the music.
          </h1>
          <p class="max-w-xl text-base leading-relaxed text-[#9CA0A6]">
            LyricType pairs a minimal, distraction-free typing engine with
            official YouTube playback and LRC-timestamped lyrics — built for
            typists, music lovers, and language learners practicing English or
            Vietnamese.
          </p>
        </div>

        <div class="space-y-4">
          <div class="flex flex-wrap items-center gap-4">
            <button
              type="button"
              @click="page = 'home'"
              class="inline-flex h-12 items-center gap-2 rounded-xl bg-[#E2B714] px-6 text-sm font-semibold text-[#111318] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
            >
              <span>Enter Home Workspace</span>
              <Icon
                name="lucide:arrow-right"
                class="h-4 w-4"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              @click="launchSampleTrack()"
              class="inline-flex h-12 items-center rounded-xl border border-(--lt-border) bg-(--lt-surface) px-5 text-sm font-medium text-[#D1D0C5] transition-colors hover:border-[#E2B714]/60 hover:text-[#E2B714] whitespace-nowrap shrink-0"
            >
              Try sample session
            </button>
          </div>
          <p class="text-xs text-[#9CA0A6]">
            Free guest mode · Optional Google sign-in for cloud history · No
            audio downloads
          </p>
        </div>
      </div>

      <div class="lg:col-span-5">
        <div
          class="relative h-full min-h-[290px] overflow-hidden rounded-xl border border-(--lt-border) bg-(--lt-surface)]"
        >
          <div
            v-if="heroImgFailed"
            class="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradien-to-br from-[#191D24] to-[#111318] p-8 text-center"
          >
            <Icon
              name="lucide:keyboard"
              class="h-10 w-10 text-[#E2B714]"
              aria-hidden="true"
            />
            <p class="font-display text-lg font-semibold text-[#D1D0C5]">
              LyricType Practice Studio
            </p>
          </div>
          <img
            v-else
            src="/images/hero_lyrictype_studio_1796878813299.jpg"
            alt="Custom dark mechanical keyboard with warm amber accent keycaps beside studio headphones"
            referrerPolicy="no-referrer"
            @error="heroImgFailed = true"
            class="h-full w-full object-cover"
          />
          <div
            class="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#111318]/92 via-[#111318]/50 to-transparent p-6"
          >
            <p
              class="truncate whitespace-nowrap text-xs font-medium tracking-wide text-[#D1D0C5]"
            >
              YouTube IFrame Player · Real-time WPM · Sheet Gate
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- {/* 2. Core Capabilities — Asymmetric Bento Grid */} -->
    <section aria-labelledby="features-heading" class="space-y-8">
      <div class="space-y-1.5 border-b border-(--lt-border) pb-5">
        <h2
          id="features-heading"
          class="font-display text-2xl font-semibold tracking-tight text-[#D1D0C5] sm:text-3xl"
        >
          Why practice with LyricType
        </h2>
        <p class="max-w-xl text-sm text-[#9CA0A6]">
          A focused typing experience engineered around musical pacing rather
          than random word lists.
        </p>
      </div>

      <div class="grid gap-5 lg:grid-cols-3">
        <!-- {/* 01 Sheet Gate Preview */} -->
        <div
          class="flex flex-col justify-between gap-6 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-6 sm:p-7 lg:col-span-2"
        >
          <div class="space-y-2">
            <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
              01. Sheet Gate playback synchronization
            </h3>
            <p class="max-w-xl text-sm leading-relaxed text-[#9CA0A6]">
              Music waits for your fingers. When enabled on LRC-timestamped
              songs, YouTube pauses at the end of the active sheet and only
              continues to the next line once you finish typing it.
            </p>
          </div>

          <div class="space-y-3 border-t border-(--lt-border) pt-5">
            <div
              class="flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <span class="inline-flex items-center gap-2 text-[#E2B714]">
                <PauseCircle class="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {{
                    demoWaiting
                      ? `Paused at end of Sheet ${demoSheetIndex + 1} — complete line to play next`
                      : `Resumed playback on Sheet ${demoSheetIndex + 1} of ${DEMO_SHEETS.length}`
                  }}
                </span>
              </span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="
                    () => {
                      demoSheetIndex = 0;
                      demoWaiting = true;
                    }
                  "
                  class="inline-flex items-center gap-1.5 rounded-lg border border-(--lt-border) px-3 py-1.5 font-medium text-[#D1D0C5] transition-colors hover:border-[#E2B714]/50 whitespace-nowrap shrink-0"
                >
                  <Icon
                    name="lucide:rotate-ccw"
                    class="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  @click="handleAdvanceDemo"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-[#E2B714] px-3.5 py-1.5 font-semibold text-[#111318] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <span>
                    {{
                      demoSheetIndex < DEMO_SHEETS.length - 1
                        ? "Complete sheet"
                        : "Replay preview"
                    }}
                  </span>
                  <Icon
                    name="lucide:arrow-right"
                    class="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <div
              class="divide-y divide-(--lt-border) rounded-lg bg-[#111318] px-4"
            >
              <button
                v-for="(sheet, idx) in DEMO_SHEETS"
                :key="sheet.time"
                type="button"
                @click="
                  () => {
                    demoSheetIndex = idx;
                    demoWaiting = idx === 0;
                  }
                "
                class="flex w-full items-center gap-4 py-3 text-left text-xs transition-colors"
              >
                <span class="shrink-0 font-mono tabular-nums text-[#9CA0A6]">
                  {{ sheet.time }}
                </span>
                <span
                  :class="[
                    `flex-1 truncate font-mono text-sm`,
                    idx === demoSheetIndex
                      ? 'text-[#D1D0C5]'
                      : idx < demoSheetIndex
                        ? 'text-[#A3BE8C]'
                        : 'text-[#646669]',
                  ]"
                >
                  {{ sheet.text }}
                </span>
                <span
                  :class="[
                    `shrink-0 font-mono text-xs font-medium`,
                    idx === demoSheetIndex
                      ? 'text-[#E2B714]'
                      : idx < demoSheetIndex
                        ? 'text-[#A3BE8C]'
                        : 'text-[#646669]',
                  ]"
                >
                  {{
                    idx === demoSheetIndex
                      ? demoWaiting
                        ? "Waiting"
                        : "Playing"
                      : idx < demoSheetIndex
                        ? "Done"
                        : "Queued"
                  }}
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- {/* 02 Five Practice Modes */} -->
        <div
          class="flex flex-col justify-between gap-6 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-6 sm:p-7"
        >
          <div class="space-y-2">
            <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
              02. Five practice modes
            </h3>
            <p class="text-sm leading-relaxed text-[#9CA0A6]">
              Switch formats at any time to train endurance, burst speed,
              accuracy, or listening comprehension.
            </p>
          </div>

          <div class="space-y-4">
            <div
              class="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Preview practice modes"
            >
              <button
                v-for="m in MODE_DETAILS"
                :key="m.id"
                type="button"
                role="tab"
                :aria-selected="m.id === selectedMode"
                @click="selectedMode = m.id"
                :class="[
                  `rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0`,
                  m.id === selectedMode
                    ? 'bg-[#E2B714] text-[#111318]'
                    : 'bg-[#111318] text-[#9CA0A6] hover:text-[#D1D0C5]',
                ]"
              >
                {{ m.label }}
              </button>
            </div>

            <div
              class="min-h-17 border-t border-(--lt-border) pt-3.5 text-sm leading-relaxed text-[#D1D0C5]"
            >
              {{ currentModeInfo?.summary }}
            </div>

            <button
              type="button"
              @click="launchSampleTrack(selectedMode)"
              class="inline-flex items-center gap-2 text-xs font-semibold text-[#E2B714] transition-opacity hover:opacity-85"
            >
              <span>Try {{ currentModeInfo?.label }}</span>
              <Icon
                name="lucide:arrow-right"
                class="h-3.5 w-3.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <!-- {/* 03 Official YouTube & LRC */} -->
        <div
          class="flex flex-col justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-6 sm:p-7"
        >
          <div class="space-y-2">
            <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
              03. Official YouTube &amp; LRC lyrics
            </h3>
            <p class="text-sm leading-relaxed text-[#9CA0A6]">
              Load videos with the official YouTube embed player, fetch synced
              lyrics from LRCLIB, or paste and edit your own LRC timestamps
              without downloading audio.
            </p>
          </div>
          <p
            class="border-t border-(--lt-border) pt-3.5 text-xs text-[#9CA0A6]"
          >
            LRCLIB search · Manual editor · LRC parser
          </p>
        </div>

        <!-- {/* 04 Unicode & Real-Time Metrics */} -->
        <div
          class="flex flex-col justify-between gap-6 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-6 sm:p-7 lg:col-span-2"
        >
          <div class="space-y-2">
            <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
              04. Real-time stats with Vietnamese &amp; Unicode IME support
            </h3>
            <p class="max-w-xl text-sm leading-relaxed text-[#9CA0A6]">
              Tracks net WPM, raw WPM, accuracy, errors, and completion
              percentage as you type, with proper NFC composition for accented
              characters and non-breaking word wrapping.
            </p>
          </div>

          <div
            class="grid gap-4 border-t border-(--lt-border) pt-5 font-mono text-xs sm:grid-cols-3"
          >
            <div>
              <p class="text-[#9CA0A6]">Net WPM</p>
              <p class="mt-1 tabular-nums text-[#E2B714]">
                (correct / 5) / min
              </p>
            </div>
            <div>
              <p class="text-[#9CA0A6]">Raw WPM</p>
              <p class="mt-1 tabular-nums text-[#D1D0C5]">(total / 5) / min</p>
            </div>
            <div>
              <p class="text-[#9CA0A6]">Accuracy</p>
              <p class="mt-1 tabular-nums text-[#A3BE8C]">
                (correct / total) × 100
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- {/* 3. How It Works — 3-Step Editorial Flow */} -->
    <section aria-labelledby="workflow-heading" class="space-y-8">
      <div class="space-y-1.5">
        <h2
          id="workflow-heading"
          class="font-display text-2xl font-semibold tracking-tight text-[#D1D0C5] sm:text-3xl"
        >
          How it works
        </h2>
        <p class="max-w-xl text-sm text-[#9CA0A6]">
          Three straightforward steps from choosing a song to reviewing your
          typing session.
        </p>
      </div>

      <div class="grid gap-8 md:grid-cols-3">
        <div
          v-for="item in WORKFLOW_STEPS"
          :key="item.step"
          class="space-y-3 border-t border-(--lt-border) pt-5"
        >
          <p class="font-mono text-xs tabular-nums text-[#E2B714]">
            {{ item.step }}.
          </p>
          <h3 class="font-display text-lg font-semibold text-[#D1D0C5]">
            {{ item.title }}
          </h3>
          <p class="text-sm leading-relaxed text-[#9CA0A6]">{{ item.body }}</p>
        </div>
      </div>
    </section>

    <!-- {/* 4. Specifications Strip */} -->
    <section
      aria-label="Platform capabilities"
      class="border-y border-(--lt-border) py-8"
    >
      <div class="grid grid-cols-2 gap-8 lg:grid-cols-4">
        <div v-for="item in SPEC_ITEMS" key="item.label" class="space-y-1">
          <p
            class="font-mono text-2xl font-bold tabular-nums text-[#D1D0C5] sm:text-3xl"
          >
            {{ item.value }}
          </p>
          <p class="text-xs text-[#9CA0A6]">{{ item.label }}</p>
        </div>
      </div>
    </section>

    <!-- {/* 5. Closing CTA */} -->
    <section
      class="rounded-xl border border-(--lt-border) bg-(--lt-surface) px-6 py-10 sm:px-10 sm:py-12"
    >
      <div
        class="flex flex-col justify-between gap-6 md:flex-row md:items-center"
      >
        <div class="max-w-xl space-y-2">
          <h2
            class="font-display text-2xl font-bold tracking-tight text-[#D1D0C5] sm:text-3xl text-balance"
          >
            Ready to practice with your favorite tracks?
          </h2>
          <p class="text-sm leading-relaxed text-[#9CA0A6]">
            Open the Home workspace to paste a YouTube link or browse pre-synced
            songs, or jump straight into a sample session right away.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            @click="page = 'home'"
            class="inline-flex h-11 items-center gap-2 rounded-xl bg-[#E2B714] px-6 text-sm font-semibold text-[#111318] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            <span>Go to Home</span>
            <Icon
              name="lucide:arrow-right"
              class="h-4 w-4"
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            @click="launchSampleTrack()"
            class="inline-flex h-11 items-center rounded-xl border border-(--lt-border) px-5 text-sm font-medium text-[#D1D0C5] transition-colors hover:border-[#E2B714]/60 hover:text-[#E2B714] whitespace-nowrap shrink-0"
          >
            Try sample session
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<style lang="scss" scoped></style>
