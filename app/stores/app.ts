const SETTINGS_KEY = "lyrictype_settings_v1";
const GUEST_HISTORY_KEY = "lyrictype_guest_history_v1";
const GUEST_FAVORITES_KEY = "lyrictype_guest_favorites_v1";

const DEFAULT_SETTINGS: UserSettingsState = {
  theme: "obsidian",
  fontSize: "lg",
  typingMode: "full",
  caretStyle: "line",
  autoScroll: true,
  soundEnabled: true,
  youtubeSyncEnabled: true,
  stepSyncEnabled: true,
};

export const useAppStore = defineStore("app", () => {
  const page = ref<AppPage>("home");
  const authReady = ref(false);
  const user = ref<AuthUserSummary | null>(null);
  const activeSong = ref<ActiveSongData | null>(null);
  const lastResult = ref<SessionResultSummary | null>(null);
  const settings = ref<UserSettingsState>(DEFAULT_SETTINGS);
  const guestHistory = ref<SessionResultSummary[]>([]);
  const guestFavorites = ref<ActiveSongData[]>([]);
  const openModal = ref<boolean>(false);

  function loadLocalSettings(): UserSettingsState {
    if (typeof window === "undefined") return DEFAULT_SETTINGS;
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  function loadLocalHistory(): SessionResultSummary[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(GUEST_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as SessionResultSummary[]) : [];
    } catch {
      return [];
    }
  }

  function loadLocalFavorites(): ActiveSongData[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(GUEST_FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as ActiveSongData[]) : [];
    } catch {
      return [];
    }
  }

  function updateSettings(patch: Partial<UserSettingsState>) {
    const next = { ...settings.value, ...patch };
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      document.documentElement.setAttribute("data-theme", next.theme);
    }
    settings.value = next;
  }

  function addGuestSession(result: any) {
    // const updated = [result, guestHistory.value].slice(0, 50);
    // if (typeof window !== "undefined") {
    //   try {
    //     window.localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(updated));
    //   } catch {
    //     // Ignore storage quota errors
    //   }
    // }
    // guestHistory.value = udpated;
  }

  function toggleGuestFavorite(song: any) {
    const current = guestFavorites.value;
    const exists = current.some(
      (s) => s.youtubeVideoId === song.youtubeVideoId,
    );
    const updated = exists
      ? current.filter((s) => s.youtubeVideoId !== song.youtubeVideoId)
      : [song, ...current].slice(0, 30);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          GUEST_FAVORITES_KEY,
          JSON.stringify(updated),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    guestFavorites.value = updated;
    return !exists;
  }

  return {
    page,
    openModal,
    authReady,
    user,
    activeSong,
    lastResult,
    settings,
    guestFavorites,
    guestHistory,
    loadLocalSettings,
    loadLocalFavorites,
    loadLocalHistory,
    updateSettings,
    addGuestSession,
    toggleGuestFavorite,
  };
});
