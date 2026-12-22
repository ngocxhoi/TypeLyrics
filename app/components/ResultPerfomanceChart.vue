<script setup lang="ts">
const props = defineProps<{ timeline: WpmSample[] }>();
const { timeline } = props;

const width = 640;
const height = 190;
const padX = 36;
const padY = 20;
const maxVal = Math.max(40, ...timeline.map((s) => Math.max(s.wpm, s.rawWpm)));
const minSec = timeline[0]!.second;
const maxSec = Math.max(minSec + 1, timeline[timeline.length - 1]!.second);

const toX = (sec: number) =>
  padX + ((sec - minSec) / (maxSec - minSec)) * (width - padX * 2);
const toY = (val: number) =>
  height - padY - (val / maxVal) * (height - padY * 2);

const wpmPoints = timeline
  .map((s) => `${toX(s.second)},${toY(s.wpm)}`)
  .join(" ");
const rawPoints = timeline
  .map((s) => `${toX(s.second)},${toY(s.rawWpm)}`)
  .join(" ");
</script>

<template>
  <div
    v-if="timeline < 2"
    class="flex h-44 items-center justify-center rounded-lg border border-(--lt-border) bg-(--lt-bg) text-xs text-[#646669]"
  >
    Complete a longer session to visualize your WPM curve over time.
  </div>

  <div v-else class="rounded-lg border border-(--lt-border) bg-(--lt-bg) p-4">
    <div class="mb-2 flex items-center justify-between text-xs text-[#646669]">
      <span>Typing Speed Over Time</span>
      <div class="flex items-center gap-4">
        <span class="text-[#E2B714]">WPM</span>
        <span class="text-[#646669]">Raw WPM</span>
      </div>
    </div>
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      class="h-44 w-full overflow-visible"
      role="img"
      aria-label="WPM performance chart over session duration"
    >
      <g v-for="ratio in [0.25, 0.5, 0.75, 1]" :key="ratio">
        <line
          :x1="padX"
          :y1="toY(maxVal * ratio)"
          :x2="width - padX"
          :y2="toY(maxVal * ratio)"
          stroke="rgba(209,208,197,0.08)"
          strokeDasharray="3 3"
        />
        <text
          :x="4"
          :y="toY(maxVal * ratio) + 4"
          fill="#646669"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          {{ Math.round(maxVal * ratio) }}
        </text>
      </g>

      <polyline
        fill="none"
        stroke="#646669"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        :points="rawPoints"
      />
      <polyline
        fill="none"
        stroke="#E2B714"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        :points="wpmPoints"
      />

      <circle
        v-for="(s, idx) in timeline"
        :key="idx"
        :cx="toX(s.second)"
        :cy="toY(s.wpm)"
        r="3"
        fill="#E2B714"
      />
    </svg>
  </div>
</template>

<style lang="scss" scoped></style>
