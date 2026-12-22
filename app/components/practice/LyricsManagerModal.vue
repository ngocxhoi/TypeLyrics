<script setup lang="ts">
interface SearchResultItem {
  id: number;
  title: string;
  artist: string;
  album: string;
  duration: number;
  isTimestamped: boolean;
  content: string;
}

interface LyricsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  songId: number | null;
  initialTitle: string;
  initialArtist: string;
  initialLyrics: string;
  onSaveLyrics: (rawContent: string, source: string) => Promise<void>;
}

const props = defineProps<{
  isOpen: boolean;
  initialTitle: string;
  initialArtist: string;
  initialLyrics: string;
}>();

const emits = defineEmits<{
  (e: "onClose"): void;
  (e: "onSaveLyrics", rawContent: string, source: string): Promise<void>;
}>();

const tab = ref<"auto" | "manual">("auto");
const queryTitle = ref("");
const queryArtist = ref("");
const searching = ref(false);
const searchError = ref<string | null>(null);
const results = ref<SearchResultItem[]>([]);

const draftText = ref("");
const saving = ref(false);
const saveError = ref<string | null>(null);

const parsedPreview = computed(() => parseLyrics(draftText.value));

const handleSearch = async () => {
  searchError.value = null;
  searching.value = true;

  try {
    const params = new URLSearchParams({
      title: queryTitle.value.trim(),
      artist: queryArtist.value.trim(),
    });
    const resp = await $fetch(`/api/lyrics/search?${params.toString()}`);
    const data = JSON.parse(resp) as {
      results?: SearchResultItem[];
      error?: string;
      message?: string;
    };
    if (!resp || data.error) {
      searchError.value =
        data.error ||
        "Automatic lyrics lookup failed. Switch to the Manual / LRC Editor tab to paste your lyrics.";
      results.value = [];
    } else {
      results.value = data.results ?? [];
      if ((data.results ?? []).length === 0) {
        searchError.value =
          data.message ||
          "No matching lyrics found. Try editing the title or paste lyrics manually.";
      }
    }
  } catch {
    searchError.value =
      "Network error while searching lyrics. Please paste lyrics manually in the editor tab.";
  } finally {
    searching.value = false;
  }
};

const handleSelectResult = async (item: SearchResultItem) => {
  draftText.value = item.content;
  saving.value = true;
  saveError.value = null;

  try {
    await emits(
      "onSaveLyrics",
      item.content,
      item.isTimestamped ? "lrclib-synced" : "lrclib-plain",
    );
    emits("onClose");
  } catch (err) {
    saveError.value =
      err instanceof Error ? err.message : "Failed to apply lyrics.";
  } finally {
    saving.value = false;
  }
};

const handleSaveManual = async () => {
  if (parsedPreview.value.lines.length === 0) {
    saveError.value = "Please enter at least one lyric line before saving.";
    return;
  }
  saveError.value = null;
  saving.value = true;
  try {
    await emits(
      "onSaveLyrics",
      draftText.value,
      parsedPreview.value.isTimestamped ? "manual-lrc" : "manual",
    );
    emits("onClose");
  } catch (err) {
    saveError.value =
      err instanceof Error ? err.message : "Failed to save lyrics.";
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  tab.value = props.initialLyrics ? "manual" : "auto";
  queryTitle.value = props.initialTitle;
  queryArtist.value = props.initialArtist;
  draftText.value = props.initialLyrics;
});
</script>

<template>
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="lyrics-modal-title"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
  >
    <div
      class="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-(--lt-border) bg-(--lt-surface) shadow-2xl"
    >
      <div
        class="flex items-center justify-between border-b border-(--lt-border) px-6 py-4"
      >
        <h2
          id="lyrics-modal-title"
          class="font-display text-lg font-semibold text-[#D1D0C5]"
        >
          Manage Song Lyrics
        </h2>
        <button
          type="button"
          @click="emits('onClose')"
          aria-label="Close lyrics manager"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#646669] hover:bg-white/5 hover:text-[#D1D0C5]"
        >
          <Icon name="lucide:x" class="h-5 w-5" />
        </button>
      </div>

      <!-- Segmented Tab Switch -->
      <div class="flex gap-2 border-b border-(--lt-border) px-6 py-3">
        <button
          type="button"
          @click="tab = 'auto'"
          :class="[
            `inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0`,
            tab === 'auto'
              ? 'bg-[#E2B714] text-[#111318]'
              : 'bg-(--lt-bg) text-[#646669] hover:text-[#D1D0C5]',
          ]"
        >
          <Icon name="lucide:search" class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Auto Search</span>
        </button>
        <button
          type="button"
          @click="tab = 'manual'"
          :class="[
            `inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0`,
            tab === 'manual'
              ? 'bg-[#E2B714] text-[#111318]'
              : 'bg-(--lt-bg) text-[#646669] hover:text-[#D1D0C5]',
          ]"
        >
          <Icon
            name="lucide:file-text"
            class="h-3.5 w-3.5"
            aria-hidden="true"
          />
          <span>Manual / LRC Editor</span>
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <div v-if="tab == 'auto'" class="space-y-5">
          <form
            @submit.prevent="handleSearch()"
            class="grid gap-3 sm:grid-cols-5"
          >
            <div class="sm:col-span-2">
              <label
                htmlFor="lyrics-search-title"
                class="mb-1 block text-xs text-[#646669]"
              >
                Song Title
              </label>
              <input
                id="lyrics-search-title"
                type="text"
                v-model="queryTitle"
                placeholder="e.g. Midnight Echoes"
                class="w-full rounded-lg border border-(--lt-border) bg-(--lt-bg) px-3 py-2 text-sm text-[#D1D0C5] focus:border-[#E2B714] focus:outline-none"
              />
            </div>
            <div class="sm:col-span-2">
              <label
                htmlFor="lyrics-search-artist"
                class="mb-1 block text-xs text-[#646669]"
              >
                Artist / Channel
              </label>
              <input
                id="lyrics-search-artist"
                type="text"
                v-model="queryArtist"
                placeholder="Artist name"
                class="w-full rounded-lg border border-(--lt-border) bg-(--lt-bg) px-3 py-2 text-sm text-[#D1D0C5] focus:border-[#E2B714] focus:outline-none"
              />
            </div>
            <div class="flex items-end">
              <button
                type="submit"
                :disabled="searching"
                class="w-full rounded-lg bg-[#E2B714] px-4 py-2 text-sm font-semibold text-[#111318] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
              >
                {{ searching ? "Searching..." : "Search" }}
              </button>
            </div>
          </form>

          <div
            v-if="searchError"
            class="rounded-lg border border-[#CA4754]/40 bg-[#CA4754]/10 p-4 text-sm text-[#D1D0C5]"
          >
            <div class="flex items-start gap-3">
              <Icon
                name="lucide:alert-triangle"
                class="mt-0.5 h-4 w-4 shrink-0 text-[#CA4754]"
                aria-hidden="true"
              />
              <div class="space-y-2">
                <p>{{ searchError }}</p>
                <button
                  type="button"
                  @click="tab = 'manual'"
                  class="text-xs font-semibold text-[#E2B714] underline underline-offset-4"
                >
                  Switch to Manual / LRC Editor
                </button>
              </div>
            </div>
          </div>

          <div v-if="results.length > 0" class="space-y-2.5">
            <p class="text-xs text-[#646669]">
              Select a matching lyrics track to load into the typing engine:
            </p>
            <div
              v-for="item in results"
              :key="item.id"
              class="flex items-center justify-between gap-4 rounded-lg border border-(--lt-border) bg-(--lt-bg) p-3.5"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-[#D1D0C5]">
                  {{ item.title }}
                </p>
                <div
                  class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#646669]"
                >
                  <span>{{ item.artist }}</span>
                  <template v-if="item.album">
                    <span aria-hidden="true">·</span>
                    <span class="truncate max-w-45">{{ item.album }}</span>
                  </template>
                  <span aria-hidden="true">·</span>
                  <span :class="item.isTimestamped ? 'text-[#A3BE8C]' : ''">
                    {{
                      item.isTimestamped ? "Timestamped LRC" : "Plain Lyrics"
                    }}
                  </span>
                </div>
              </div>
              <button
                type="button"
                :disabled="saving"
                @click="handleSelectResult(item)"
                class="inline-flex items-center gap-1.5 rounded-lg bg-[#E2B714] px-3.5 py-2 text-xs font-semibold text-[#111318] hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Icon
                  name="lucide:check"
                  class="h-3.5 w-3.5"
                  aria-hidden="true"
                />
                <span>Use Lyrics</span>
              </button>
            </div>
          </div>
        </div>
        <form v-else @submit.prevent="handleSaveManual" class="space-y-4">
          <div>
            <div class="mb-1.5 flex items-center justify-between gap-4">
              <label
                htmlFor="manual-lyrics-textarea"
                class="text-xs font-medium text-[#D1D0C5]"
              >
                Paste Plain Lyrics or LRC Timestamps
              </label>
              <span class="font-mono text-xs tabular-nums text-[#646669]">
                {{ parsedPreview.lines.length }} lines ·{{ " " }}
                {{
                  parsedPreview.isTimestamped
                    ? "LRC Sync Detected"
                    : "Plain Text"
                }}
              </span>
            </div>
            <textarea
              id="manual-lyrics-textarea"
              rows="{11}"
              v-model="draftText"
              placeholder="[00:12.50] City lights blur through the midnight glass\n[00:18.00] Quiet keys click as the minutes pass"
              class="w-full rounded-lg border border-(--lt-border) bg-(--lt-bg p-4 font-mono text-sm leading-relaxed text-[#D1D0C5] placeholder:text-[#646669] focus:border-[#E2B714] focus:outline-none"
            />
          </div>

          <p
            v-if="saveError"
            role="alert"
            class="text-xs font-medium text-[#CA4754]"
          >
            {{ saveError }}
          </p>

          <div class="flex items-center justify-end gap-3">
            <button
              type="button"
              @click="emits('onClose')"
              class="rounded-lg border border-(--lt-border) px-4 py-2 text-xs font-semibold text-[#646669] hover:text-[#D1D0C5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-[#E2B714] px-5 py-2 text-xs font-semibold text-[#111318] hover:opacity-90 disabled:opacity-50"
            >
              {{ saving ? "Saving..." : "Save & Practice" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped></style>
