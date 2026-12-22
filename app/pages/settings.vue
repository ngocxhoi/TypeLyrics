<script setup lang="ts">
const appStore = useAppStore();
const { settings } = storeToRefs(appStore);

const syncMessage = ref<string | null>(null);

const persistSetting = async (patch: Partial<UserSettingsState>) => {
  settings.value = { ...settings.value, ...patch };
  if (!appStore.user) {
    syncMessage.value = "Saved locally to browser preferences.";
    return;
  }
  try {
    const resp = await $fetch("/api/user/settings", {
      method: "PUT",
      body: JSON.stringify({ ...settings.value }),
    });
    syncMessage.value = resp
      ? "Preferences synced to your account."
      : "Saved locally.";
  } catch {
    syncMessage.value = "Saved locally.";
  }
};
</script>

<template>
  <main class="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
    <div class="border-b border-(--lt-border) pb-5">
      <h1 class="font-display text-3xl font-bold text-[#D1D0C5]">
        Practice Settings
      </h1>
      <p class="mt-1 text-sm text-[#646669]">
        Customize typing ergonomics, caret feedback, audio cues, and YouTube
        synchronization.
      </p>
    </div>

    <p
      v-if="syncMessage"
      role="status"
      class="text-xs font-medium text-[#A3BE8C]"
    >
      {{ syncMessage }}
    </p>

    <div class="space-y-6">
      <!-- {/* Theme */} -->
      <section
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5"
      >
        <div>
          <h2 class="text-sm font-semibold text-[#D1D0C5]">Studio Theme</h2>
          <p class="text-xs text-[#646669]">
            Choose your dark contrast palette.
          </p>
        </div>
        <div class="flex gap-1.5 rounded-lg bg-(--lt-bg) p-1">
          <button
            v-for="opt in ['obsidian', 'carbon', 'midnight'] as ThemeOption[]"
            :key="opt"
            type="button"
            @click="persistSetting({ theme: opt })"
            :class="[
              `rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors`,
              settings.theme === opt
                ? 'bg-[#E2B714] text-[#111318]'
                : 'text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            {{ opt }}
          </button>
        </div>
      </section>

      <!-- {/* Font Size */} -->
      <section
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5"
      >
        <div>
          <h2 class="text-sm font-semibold text-[#D1D0C5]">Lyrics Font Size</h2>
          <p class="text-xs text-[#646669]">
            Adjust monospace readability in the typing arena.
          </p>
        </div>
        <div class="flex gap-1.5 rounded-lg bg-(--lt-bg) p-1">
          <button
            v-for="opt in [
              { id: 'md', label: 'Medium' },
              { id: 'lg', label: 'Large' },
              { id: 'xl', label: 'Extra Large' },
            ] as Array<{ id: FontSizeOption; label: string }>"
            :key="opt.id"
            type="button"
            @click="persistSetting({ fontSize: opt.id })"
            :class="[
              `rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap`,
              settings.fontSize === opt.id
                ? 'bg-[#E2B714] text-[#111318]'
                : 'text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            {{ opt.label }}
          </button>
        </div>
      </section>

      <!-- {/* Caret Style */} -->
      <section
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5"
      >
        <div>
          <h2 class="text-sm font-semibold text-[#D1D0C5]">Caret Style</h2>
          <p class="text-xs text-[#646669]">
            Visual cursor indicator on the active character.
          </p>
        </div>
        <div class="flex gap-1.5 rounded-lg bg-(--lt-bg) p-1">
          <button
            v-for="opt in ['line', 'block', 'underline'] as CaretStyleOption[]"
            :key="opt"
            type="button"
            @click="persistSetting({ caretStyle: opt })"
            :class="[
              `rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors`,
              settings.caretStyle === opt
                ? 'bg-[#E2B714] text-[#111318]'
                : 'text-[#646669] hover:text-[#D1D0C5]',
            ]"
          >
            {{ opt }}
          </button>
        </div>
      </section>

      <!-- {/* Default Typing Mode */} -->
      <section
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--lt-border) bg-(--lt-surface) p-5"
      >
        <div>
          <h2 class="text-sm font-semibold text-[#D1D0C5]">
            Default Typing Mode
          </h2>
          <p class="text-xs text-[#646669]">
            Starting mode when opening a new track.
          </p>
        </div>
        <select
          aria-label="Default typing mode"
          v-model="settings.typingMode"
          @click="persistSetting({ typingMode: settings.typingMode })"
          class="h-10 rounded-lg border border-(--lt-border) bg-(--lt-bg) px-3 text-xs font-semibold text-[#D1D0C5] focus:border-[#E2B714] focus:outline-none"
        >
          <option value="full">Full Lyrics</option>
          <option value="line">Line by Line</option>
          <option value="timed">Timed Challenge</option>
          <option value="random">Random Lines</option>
          <option value="listening">Listening Mode</option>
        </select>
      </section>

      <!-- {/* Toggles */} -->
      <section
        class="divide-y divide-(--lt-border) rounded-xl border border-(--lt-border) bg-(--lt-surface)]"
      >
        <div class="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 class="text-sm font-semibold text-[#D1D0C5]">
              Mechanical Keystroke Sound
            </h2>
            <p class="text-xs text-[#646669]">
              Subtle synthesized audio click on key press.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="settings.soundEnabled"
            aria-label="Toggle mechanical keystroke sound"
            @click="persistSetting({ soundEnabled: !settings.soundEnabled })"
            :class="[
              `h-7 w-12 rounded-full p-1 transition-colors`,
              settings.soundEnabled ? 'bg-[#E2B714]' : 'bg-[#2C313A]',
            ]"
          >
            <span
              :class="[
                `block h-5 w-5 rounded-full bg-[#111318] transition-transform`,
                settings.soundEnabled ? 'translate-x-5' : 'translate-x-0',
              ]"
            />
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 class="text-sm font-semibold text-[#D1D0C5]">
              Auto-Scroll Active Lyric
            </h2>
            <p class="text-xs text-[#646669]">
              Keep the current typing line centered in view.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="settings.autoScroll"
            aria-label="Toggle auto-scroll active lyric"
            @click="persistSetting({ autoScroll: !settings.autoScroll })"
            :class="[
              `h-7 w-12 rounded-full p-1 transition-colors`,
              settings.autoScroll ? 'bg-[#E2B714]' : 'bg-[#2C313A]',
            ]"
          >
            <span
              :class="[
                `block h-5 w-5 rounded-full bg-[#111318] transition-transform`,
                settings.autoScroll ? 'translate-x-5' : 'translate-x-0',
              ]"
            />
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 class="text-sm font-semibold text-[#D1D0C5]">
              YouTube Timestamp Synchronization
            </h2>
            <p class="text-xs text-[#646669]">
              Highlight lyric lines matching playback time for LRC songs.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="settings.youtubeSyncEnabled"
            aria-label="Toggle YouTube timestamp synchronization"
            @click="
              persistSetting({
                youtubeSyncEnabled: !settings.youtubeSyncEnabled,
              })
            "
            :class="[
              `h-7 w-12 rounded-full p-1 transition-colors`,
              settings.youtubeSyncEnabled ? 'bg-[#E2B714]' : 'bg-[#2C313A]',
            ]"
          >
            <span
              :class="[
                `block h-5 w-5 rounded-full bg-[#111318] transition-transform`,
                settings.youtubeSyncEnabled ? 'translate-x-5' : 'translate-x-0',
              ]"
            />
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 class="text-sm font-semibold text-[#D1D0C5]">
              Sheet-by-Sheet Playback Gate
            </h2>
            <p class="text-xs text-[#646669]">
              Pause audio at the end of the current sheet until you finish
              typing it, then continue automatically.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="settings.stepSyncEnabled"
            aria-label="Toggle sheet-by-sheet playback gate"
            @click="
              persistSetting({ stepSyncEnabled: !settings.stepSyncEnabled })
            "
            :class="[
              `h-7 w-12 rounded-full p-1 transition-colors`,
              settings.stepSyncEnabled ? 'bg-[#E2B714]' : 'bg-[#2C313A]',
            ]"
          >
            <span
              :class="[
                `block h-5 w-5 rounded-full bg-[#111318] transition-transform`,
                settings.stepSyncEnabled ? 'translate-x-5' : 'translate-x-0',
              ]"
            />
          </button>
        </div>
      </section>
    </div>
  </main>
</template>

<style lang="scss" scoped></style>
