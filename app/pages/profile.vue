<script setup lang="ts">
interface CloudFavoriteItem {
  id: number;
  youtubeVideoId: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  duration: number;
}

interface CloudProfileResponse {
  user: { name: string; email: string };
  stats: {
    totalSessions: number;
    personalBestWpm: number;
    avgWpm: number;
    avgAccuracy: number;
    totalPracticeSeconds: number;
  };
  favorites: CloudFavoriteItem[];
}

const appStore = useAppStore();
const { guestFavorites, guestHistory } = appStore;
const { page, user, activeSong, openModal } = storeToRefs(appStore);

const cloudData = ref<CloudProfileResponse | null>(null);
const loading = ref(false);
const nameDraft = ref(user.value?.displayName ?? "");
const savingName = ref(false);
const statusMsg = ref<string | null>(null);

const { logOut } = useCustomAuth();

let active = true;

onUnmounted(() => {
  active = false;
});

onMounted(() => {
  if (!user.value) {
    cloudData.value = null;
    return;
  }

  loading.value = true;

  $fetch("/api/user/profile")
    .then((data) => (data ? (JSON.parse(data) as CloudProfileResponse) : null))
    .then((data) => {
      if (active && data) {
        cloudData.value = data;
        nameDraft.value = data.user.name;
      }
    })
    .catch((err) => {
      console.error("Lỗi tải profile:", err);
    })
    .finally(() => {
      if (active) {
        loading.value = false;
      }
    });
});

watch(user, (val) => {
  if (!val) {
    cloudData.value = null;
    return;
  }

  loading.value = true;

  $fetch("/api/user/profile")
    .then((data) => (data ? (JSON.parse(data) as CloudProfileResponse) : null))
    .then((data) => {
      if (active && data) {
        cloudData.value = data;
        nameDraft.value = data.user.name;
      }
    })
    .catch((err) => {
      console.error("Lỗi tải profile:", err);
    })
    .finally(() => {
      if (active) {
        loading.value = false;
      }
    });
});

const guestStats = computed(() => {
  const totalSessions = guestHistory.length;
  const personalBestWpm = guestHistory.reduce((m, s) => Math.max(m, s.wpm), 0);
  const avgWpm =
    totalSessions > 0
      ? Math.round(
          guestHistory.reduce((sum, s) => sum + s.wpm, 0) / totalSessions,
        )
      : 0;
  const totalPracticeSeconds = guestHistory.reduce(
    (sum, s) => sum + s.duration,
    0,
  );
  return { totalSessions, personalBestWpm, avgWpm, totalPracticeSeconds };
});

const handleSaveName = async () => {
  if (!user.value || !nameDraft.value.trim()) return;
  savingName.value = true;
  statusMsg.value = null;
  try {
    const resp = await authFetch("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({ name: nameDraft.value.trim() }),
    });
    if (resp.ok) {
      user.value = { ...user.value, displayName: nameDraft.value.trim() };
      statusMsg.value = "Display name updated.";
    } else {
      statusMsg.value = "Failed to update display name.";
    }
  } catch {
    statusMsg.value = "Could not reach server.";
  } finally {
    savingName.value = false;
  }
};

const handleOpenFavorite = async (idOrVideoId: number | string) => {
  try {
    const resp = await fetch(
      `/api/songs/${encodeURIComponent(String(idOrVideoId))}`,
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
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
    }
  } catch {
    page.value = "home";
  }
};

const stats = computed(() =>
  user.value && cloudData.value ? cloudData.value.stats : guestStats.value,
);
</script>

<template>
  <main class="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
    <div
      class="flex flex-wrap items-center justify-between gap-4 border-b border-(--lt-border) pb-6"
    >
      <div>
        <h1 class="font-display text-3xl font-bold text-[#D1D0C5]">
          {{ user ? user.displayName : "Guest Typist" }}
        </h1>
        <p class="mt-1 text-sm text-[#646669]">
          {{
            user
              ? `${user.email} · Synced account`
              : "Guest Mode · Sign in with Google to save favorites and personal records to your account."
          }}
        </p>
      </div>

      <button
        v-if="user"
        type="button"
        @click="logOut()"
        class="inline-flex items-center gap-2 rounded-xl border border-(--lt-border) bg-(--lt-surface) px-4 py-2.5 text-sm font-semibold text-[#D1D0C5] hover:border-[#CA4754]/50 hover:text-[#CA4754]"
      >
        <Icon name="lucide:log-out" class="h-4 w-4" aria-hidden="true" />
        <span>Sign Out</span>
      </button>
      <button
        v-else
        type="button"
        @click="openModal = true"
        class="inline-flex items-center gap-2 rounded-xl bg-[#E2B714] px-5 py-2.5 text-sm font-semibold text-[#111318] hover:opacity-90"
      >
        <Icon name="lucide:log-in" class="h-4 w-4" aria-hidden="true" />
        <span>Sign In with Google</span>
      </button>
    </div>

    <!-- {/* Personal Records */} -->
    <section class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
        <span class="text-xs text-[#646669]">Personal Best</span>
        <p
          class="mt-1 font-mono text-3xl font-bold tabular-nums text-[#E2B714]"
        >
          {{ stats?.personalBestWpm }} WPM
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
        <span class="text-xs text-[#646669]">Average Speed</span>
        <p
          class="mt-1 font-mono text-3xl font-bold tabular-nums text-[#D1D0C5]"
        >
          {{ stats?.avgWpm }} WPM
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
        <span class="text-xs text-[#646669]">Practice Time</span>
        <p
          class="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#D1D0C5]"
        >
          {{ formatDuration(stats?.totalPracticeSeconds) }}
        </p>
      </div>
      <div class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5">
        <span class="text-xs text-[#646669]">Sessions</span>
        <p
          class="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#A3BE8C]"
        >
          {{ stats?.totalSessions }}
        </p>
      </div>
    </section>

    <section
      class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-6"
    >
      <h2 class="font-display text-lg font-semibold text-[#D1D0C5]">
        Account Profile
      </h2>
      <form
        @submit.prevent="handleSaveName"
        class="mt-4 flex flex-wrap items-end gap-3"
      >
        <div class="min-w-55 flex-1 max-w-sm">
          <label
            htmlFor="profile-name-input"
            class="mb-1.5 block text-xs text-[#646669]"
          >
            Display Name
          </label>
          <input
            id="profile-name-input"
            type="text"
            v-model="nameDraft"
            class="h-10 w-full rounded-lg border border-(--lt-border) bg-(--lt-bg) px-3 text-sm text-[#D1D0C5] focus:border-[#E2B714] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          :disabled="savingName"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E2B714] px-4 text-xs font-semibold text-[#111318] hover:opacity-90 disabled:opacity-50"
        >
          <Icon name="lucide:save" class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ savingName ? "Saving..." : "Save Name" }}</span>
        </button>
      </form>
      <p v-if="statusMsg" class="mt-2 text-xs text-[#A3BE8C]">
        {{ statusMsg }}
      </p>
    </section>

    <!-- {/* Favorite Songs */} -->
    <section class="space-y-4">
      <h2 class="font-display text-xl font-semibold text-[#D1D0C5]">
        Favorite Songs
      </h2>
      <div
        v-if="loading"
        class="h-24 animate-pulse rounded-xl border border-(--lt-border) bg-(--lt-surface)]"
      />
      <div
        v-else-if="
          (user ? (cloudData?.favorites ?? []) : guestFavorites).length === 0
        "
        class="rounded-xl border border-(--lt-border) bg-(--lt-surface) p-8 text-center"
      >
        <p class="text-sm text-[#646669]">
          No favorite songs saved yet. Click Favorite while practicing any track
          to pin it here.
        </p>
      </div>
      <div v-else class="grid gap-4 sm:grid-cols-2">
        <div
          v-for="fav in user ? (cloudData?.favorites ?? []) : guestFavorites"
          :key="fav.youtubeVideoId"
          class="flex items-center justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-4"
        >
          <div class="flex items-center gap-3 min-w-0">
            <img
              :src="fav.thumbnailUrl"
              :alt="fav.title"
              referrerPolicy="no-referrer"
              class="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#0B0D11]"
            />
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-[#D1D0C5]">
                {{ fav.title }}
              </p>
              <p class="truncate text-xs text-[#646669]">{{ fav.artist }}</p>
            </div>
          </div>
          <button
            type="button"
            @click="
              handleOpenFavorite(
                'id' in fav && fav.id ? fav.id : fav.youtubeVideoId,
              )
            "
            class="inline-flex items-center gap-1.5 rounded-lg bg-[#E2B714] px-3.5 py-2 text-xs font-semibold text-[#111318] shrink-0"
          >
            <Icon name="lucide:play" class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Practice</span>
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<style lang="scss" scoped></style>
