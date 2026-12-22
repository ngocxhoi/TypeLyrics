<script setup lang="ts">
const { lastResult } = useAppStore();
const { page } = storeToRefs(useAppStore());
const copied = ref(false);

const handleShare = async () => {
  if (!lastResult) return;
  const summary = `LyricType · ${lastResult.songTitle} (${lastResult.songArtist}) — ${lastResult.wpm} WPM · ${lastResult.accuracy}% accuracy · ${lastResult.completionPct}% complete`;
  try {
    await navigator.clipboard.writeText(summary);
    copied.value = true;
    window.setTimeout(() => (copied.value = false), 2500);
  } catch {
    copied.value = false;
  }
};
</script>

<template>
  <main
    v-if="!lastResult"
    class="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6"
  >
    <h1 class="font-display text-2xl font-bold text-[#D1D0C5]">
      No session results yet
    </h1>
    <p class="mt-2 text-sm text-[#646669]">
      Complete a typing session on any track to inspect your WPM, accuracy, and
      mistake analysis.
    </p>
    <button
      type="button"
      @click="page = 'home'"
      class="mt-6 rounded-xl bg-[#E2B714] px-6 py-3 text-sm font-semibold text-[#111318]"
    >
      Choose a Song
    </button>
  </main>

  <main v-else class="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
    <div
      class="flex flex-wrap items-center justify-between gap-4 border-b border-(--lt-border) pb-6"
    >
      <div>
        <p class="text-xs font-semibold text-[#E2B714]">Session Complete</p>
        <h1 class="mt-1 font-display text-3xl font-bold text-[#D1D0C5]">
          {{ lastResult.songTitle }}
        </h1>
        <div
          class="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#646669]"
        >
          <span>{{ lastResult.songArtist }}</span>
          <span aria-hidden="true">·</span>
          <span class="capitalize">{{ lastResult.typingMode }} mode</span>
          <span aria-hidden="true">·</span>
          <span class="font-mono tabular-nums">{{
            formatDuration(lastResult.duration)
          }}</span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          @click="page = 'practice'"
          class="inline-flex items-center gap-2 rounded-xl bg-[#E2B714] px-5 py-2.5 text-sm font-semibold text-[#111318] hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <Icon name="lucide:rotate-ccw" class="h-4 w-4" aria-hidden="true" />
          <span>Retry Song</span>
        </button>
        <button
          type="button"
          @click="handleShare"
          class="inline-flex items-center gap-2 rounded-xl border border-(--lt-border) bg-(--lt-surface) px-4 py-2.5 text-sm font-medium text-[#D1D0C5] hover:border-[#E2B714]/50 whitespace-nowrap shrink-0"
        >
          <template v-if="copied">
            <Icon
              name="lucide:check"
              class="h-4 w-4 text-[#A3BE8C]"
              aria-hidden="true"
            />
            <span>Copied</span>
          </template>
          <template v-else>
            <Icon name="lucide:share-2" class="h-4 w-4" aria-hidden="true" />
            <span>Share</span>
          </template>
        </button>
      </div>
    </div>

    <!-- {/* Primary KPI Grid */} -->
    <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Average WPM</span>
        <p
          class="mt-1 font-mono text-3xl font-bold tabular-nums text-[#E2B714]"
        >
          {{ lastResult.wpm }}
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Peak WPM</span>
        <p
          class="mt-1 font-mono text-3xl font-bold tabular-nums text-[#D1D0C5]"
        >
          {{ lastResult.maxWpm }}
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Raw WPM</span>
        <p
          class="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#D1D0C5]"
        >
          {{ lastResult.rawWpm }}
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Accuracy</span>
        <p
          class="mt-1 font-mono text-3xl font-bold tabular-nums text-[#A3BE8C]"
        >
          {{ lastResult.accuracy }}%
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Mistakes</span>
        <p
          class="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#CA4754]"
        >
          {{ lastResult.mistakes.length }}
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4">
        <span class="text-xs text-[#646669]">Completion</span>
        <p
          class="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#D1D0C5]"
        >
          {{ lastResult.completionPct }}%
        </p>
      </div>
    </div>

    <!-- {/* Performance Curve */} -->
    <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
      <ResultPerfomanceChart :timeline="lastResult.timeline" />
    </div>

    <!-- {/* Mistake Analysis & Secondary Navigation */} -->
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
        <h2 class="font-display text-base font-semibold text-[#D1D0C5]">
          Error Analysis
        </h2>
        <p
          v-if="lastResult.mistakes.length === 0"
          class="mt-3 text-sm text-[#A3BE8C]"
        >
          Zero mistakes recorded during this run.
        </p>
        <div v-else class="mt-3 flex flex-wrap gap-2">
          <div
            v-for="(m, idx) in lastResult.mistakes.slice(0, 18)"
            :key="idx"
            class="rounded-lg border border-(--lt-border) bg-(--lt-bg) px-3 py-1.5 font-mono text-xs"
          >
            <span class="text-[#646669]">expected </span>
            <span class="text-[#A3BE8C]">
              {{ m.expected === " " ? "␣" : m.expected }}
            </span>
            <span class="text-[#646669]"> typed </span>
            <span class="text-[#CA4754]">
              {{ m.actual === " " ? "␣" : m.actual }}
            </span>
          </div>
        </div>
      </div>

      <div
        class="flex flex-col justify-between rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5"
      >
        <div>
          <h2 class="font-display text-base font-semibold text-[#D1D0C5]">
            Next Steps
          </h2>
          <p class="mt-1.5 text-sm text-[#646669]">
            Your result has been recorded. Review past runs in History or pick a
            new track.
          </p>
        </div>
        <div class="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            @click="page = 'history'"
            class="inline-flex items-center gap-2 rounded-lg border border-(--lt-border) px-4 py-2 text-xs font-semibold text-[#D1D0C5] hover:border-[#E2B714]/50"
          >
            <Icon
              name="lucide:history"
              class="h-3.5 w-3.5"
              aria-hidden="true"
            />
            <span>View History</span>
          </button>
          <button
            type="button"
            @click="page = 'home'"
            class="inline-flex items-center gap-2 rounded-lg border border-(--lt-border) px-4 py-2 text-xs font-semibold text-[#D1D0C5] hover:border-[#E2B714]/50"
          >
            <Icon name="lucide:home" class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Songs</span>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<style lang="scss" scoped></style>
