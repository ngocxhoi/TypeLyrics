<script setup lang="ts">
const props = defineProps<{
  videoId: string;
  title: string;
  thumbnailUrl: string;
}>();
const emits = defineEmits<{
  (e: "onTimeUpdate", seconds: number): void;
  (e: "onPlayStateChange", isPlaying: boolean): void;
}>();

const { videoId } = toRefs(props);

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: {
              data: number;
              target: YTPlayerInstance;
            }) => void;
            onError?: (event: { data: number }) => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const playerReady = ref(false);
const isPlaying = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const volume = ref(80);
const muted = ref(false);
const playerError = ref<string | null>(null);

let ytApiPromise: Promise<void> | null = null;
const containerRef = ref<HTMLDivElement | null>(null);
const playerRef = ref<YTPlayerInstance | null>(null);

const togglePlay = () => {
  if (!playerRef.value || !playerReady.value) return;
  if (isPlaying.value) {
    playerRef.value.pauseVideo();
  } else {
    playerRef.value.playVideo();
  }
};

const handleSeek = (nextSec: number) => {
  currentTime.value = nextSec;
  emits("onTimeUpdate", nextSec);
  if (playerRef.value && playerReady.value) {
    playerRef.value.seekTo(nextSec, true);
  }
};

const handleVolumeChange = (nextVol: number) => {
  volume.value = nextVol;
  if (nextVol === 0) {
    muted.value = true;
  } else if (muted.value) {
    muted.value = false;
    playerRef.value?.unMute();
  }
  if (playerRef.value && playerReady.value) {
    playerRef.value.setVolume(nextVol);
  }
};

const toggleMute = () => {
  if (!playerRef.value || !playerReady.value) return;
  if (muted.value) {
    playerRef.value.unMute();
    muted.value = false;
  } else {
    muted.value = true;
    playerRef.value.mute();
  }
};

const seekTo = (seconds: number) => {
  currentTime.value = seconds;
  emits("onTimeUpdate", seconds);
  if (playerRef.value && playerReady.value)
    playerRef.value.seekTo(seconds, true);
};
const play = () => {
  if (playerRef.value && playerReady) playerRef.value.playVideo();
};
const pause = () => {
  if (playerRef.value && playerReady) playerRef.value.pauseVideo();
};

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const timeout = window.setTimeout(() => {
      reject(new Error("YouTube player script timed out"));
    }, 6000);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (prevCallback) prevCallback();
      resolve();
    };

    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("Failed to load YouTube IFrame API"));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

watch(
  videoId,
  (newVideoId, oldVideoId, onCleanup) => {
    let cancelled = false;
    playerError.value = null;
    playerReady.value = false;
    isPlaying.value = false;
    currentTime.value = 0;

    onCleanup(() => {
      cancelled = true;
      if (playerRef.value) {
        try {
          playerRef.value.destroy();
        } catch {
          // Ignore cleanup errors
        }
        playerRef.value = null;
      }
    });

    loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !containerRef.value || !window.YT?.Player) return;
        containerRef.value.innerHTML = "";
        const mountEl = document.createElement("div");
        containerRef.value.appendChild(mountEl);

        playerRef.value = new window.YT.Player(mountEl, {
          videoId: newVideoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerReady.value = true;
              e.target.setVolume(volume.value);
              const dur = e.target.getDuration();
              if (dur > 0) duration.value = dur;
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const playing = e.data === window.YT?.PlayerState?.PLAYING;
              isPlaying.value = playing;
              emits("onPlayStateChange", playing);
              const dur = e.target.getDuration();
              if (dur > 0) duration.value = dur;
            },
            onError: (e) => {
              if (cancelled) return;
              if (playerRef.value) {
                try {
                  playerRef.value.destroy();
                } catch {
                  // Ignore destroy errors
                }
                playerRef.value = null;
              }
              if (e.data === 101 || e.data === 150) {
                playerError.value =
                  "Video embedding is restricted by the owner. You can still practice typing lyrics independently.";
              } else if (e.data === 100) {
                playerError.value =
                  "This YouTube video is private or unavailable. You can still practice lyrics independently.";
              } else {
                playerError.value =
                  "Unable to load YouTube playback. Practice lyrics independently below.";
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          playerError.value =
            "YouTube player could not connect right now. Practice lyrics independently.";
        }
      });
  },
  { immediate: true },
);

watch(
  [isPlaying, playerReady],
  ([isPlaying, playerReady], oldVal, onCleanup) => {
    if (!isPlaying || !playerReady) return;
    const timer = window.setInterval(() => {
      if (!playerRef.value) return;
      try {
        const t = playerRef.value.getCurrentTime();
        if (Number.isFinite(t)) {
          currentTime.value = t;
          emits("onTimeUpdate", t);
        }
      } catch {
        // Ignore transient read error
      }
    }, 200);

    onCleanup(() => {
      window.clearInterval(timer);
    });
  },
);

defineExpose({ seekTo, play, pause });
</script>

<template>
  <div
    class="rounded-xl border border-(--lt-border) bg-(--lt-surface) overflow-hidden"
  >
    <div class="relative aspect-video w-full bg-[#0B0D11]">
      <div
        v-if="playerError"
        key="player-error"
        class="relative flex h-full w-full flex-col items-center justify-center bg-[#0B0D11] p-5 text-center"
      >
        <img
          :src="thumbnailUrl"
          :alt="title"
          referrerPolicy="no-referrer"
          class="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div class="relative z-10 max-w-sm space-y-2">
          <Icon
            name="lucide:alert-circle"
            class="mx-auto h-6 w-6 text-[#E2B714]"
            aria-hidden="true"
          />
          <p class="text-sm font-medium text-[#D1D0C5]">{{ playerError }}</p>
        </div>
      </div>
      <div
        v-else
        key="player-mount"
        ref="containerRef"
        class="h-full w-full [&_iframe]:h-full [&_iframe]:w-full"
      />
    </div>

    <!-- Custom Transport Controls -->
    <div
      class="flex flex-wrap items-center gap-3 border-t border-(--lt-border) px-4 py-3"
    >
      <button
        type="button"
        :disabled="!playerReady || Boolean(playerError)"
        @click="togglePlay()"
        :aria-label="isPlaying ? 'Pause video' : 'Play video'"
        class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E2B714] text-[#111318] transition-transform hover:scale-[1.03] disabled:opacity-40"
      >
        <Icon v-if="isPlaying" name="lucide:pause" class="h-4 w-4" />
        <Icon v-else name="lucide:play" class="h-4 w-4 ml-0.5" />
      </button>

      <button
        type="button"
        :disabled="!playerReady || Boolean(playerError)"
        @click="handleSeek(0)"
        aria-label="Restart video playback"
        class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-(--lt-border) text-[#D1D0C5] hover:border-[#E2B714]/50 disabled:opacity-40"
      >
        <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
      </button>

      <div class="flex min-w-28.75 flex-1 items-center gap-2.5">
        <span
          class="font-mono text-xs tabular-nums text-[#646669] whitespace-nowrap shrink-0"
        >
          {{ formatDuration(currentTime) }}
        </span>
        <input
          type="range"
          aria-label="Seek video position"
          :min="0"
          :max="duration > 0 ? Math.floor(duration) : 240"
          :value="Math.floor(currentTime)"
          :disabled="!playerReady || Boolean(playerError)"
          @click="
            (e: Event) =>
              handleSeek(Number((e.target as HTMLInputElement).value))
          "
          class="h-1.5 flex-1 min-w-10 cursor-pointer accent-[#E2B714] disabled:opacity-40"
        />
        <span
          class="font-mono text-xs tabular-nums text-[#646669] whitespace-nowrap shrink-0"
        >
          {{ duration > 0 ? formatDuration(duration) : "--:--" }}
        </span>
      </div>

      <div class="flex items-center gap-1.5 pl-1.5">
        <button
          type="button"
          :disabled="!playerReady || Boolean(playerError)"
          @click="toggleMute()"
          :aria-label="muted ? 'Unmute video' : 'Mute video'"
          class="inline-flex h-8 w-8 items-center justify-center rounded text-[#646669] hover:text-[#D1D0C5] disabled:opacity-40"
        >
          <Icon
            name="lucide:volume-x"
            v-if="muted || volume === 0"
            class="h-4 w-4"
          />
          <Icon name="lucide:volume-2" v-else class="h-4 w-4" />
        </button>
        <input
          type="range"
          aria-label="Video volume"
          :min="0"
          :max="100"
          :value="muted ? 0 : volume"
          :disabled="!playerReady || Boolean(playerError)"
          @click="
            (e: Event) =>
              handleVolumeChange(Number((e.target as HTMLInputElement).value))
          "
          class="h-1.5 w-20 cursor-pointer accent-[#E2B714] disabled:opacity-40"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped></style>
