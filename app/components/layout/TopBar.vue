<script setup lang="ts">
import { FetchError } from "ofetch";

const NAV_ITEMS = [
  { id: "practice", label: "Practice" },
  { id: "history", label: "History" },
  { id: "profile", label: "Profile" },
  { id: "settings", label: "Settings" },
] as { id: AppPage; label: string }[];

const appStore = useAppStore();
const { activeSong } = appStore;
const { page, user, openModal } = storeToRefs(appStore);
const { logIn, logOut, signUp } = useCustomAuth();

const authBusy = ref<boolean>(false);
const authError = ref<string | null>();
const mobileOpen = ref<boolean>(false);
const tab = ref<"logIn" | "signUp">("logIn");
const data = reactive<{
  name: string | undefined;
  email: string;
  password: string;
}>({
  name: undefined,
  email: "",
  password: "",
});

const handleAuthAction = async () => {
  authError.value = null;
  authBusy.value = true;
  try {
    if (tab.value == "logIn") {
      await logIn(data);
    } else if (tab.value == "signUp") {
      await signUp(data);
    }
  } catch (err) {
    const msg =
      err instanceof FetchError
        ? err.message
        : "Authentication could not be completed.";
    if (msg.includes("popup-closed-by-user")) {
      authError.value =
        "Sign-in popup was blocked or cancelled. You can continue in Guest mode.";
    }
  } finally {
    authBusy.value = false;
    openModal.value = false;
  }
};

const handleNavClick = (target: AppPage) => {
  mobileOpen.value = false;
  if (target === "practice" && !activeSong) {
    page.value = "home";
    return;
  }
  page.value = target;
};
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-(--lt-border) bg-(--lt-bg)/95 backdrop-blur-sm"
  >
    <div
      class="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6"
    >
      <!-- Zone 1: Single text element wordmark -->
      <button
        type="button"
        @click="handleNavClick('home')"
        class="font-display select-none text-xl font-bold tracking-tight text-[#E2B714] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B714] whitespace-nowrap shrink-0"
      >
        TypeLyrics
      </button>

      <!-- Zone 2: 4 concise single-line text nav links -->
      <nav
        aria-label="Primary navigation"
        class="hidden md:flex items-center gap-7"
      >
        <button
          v-for="item in NAV_ITEMS"
          :key="item.id"
          type="button"
          @click="handleNavClick(item.id)"
          :class="[
            'text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B714]',
            page == item.id || (item.id == 'practice' && page == 'results')
              ? 'border-[#E2B714] text-[#D1D0C5]'
              : 'border-transparent text-[#646669] hover:text-[#D1D0C5]',
          ]"
        >
          {{ item.label }}
        </button>
      </nav>

      <!-- Zone 3: 1 primary action -->
      <div class="flex items-center gap-3 shrink-0">
        <UModal v-model:open="openModal">
          <button
            @click="
              async () => {
                if (user) {
                  await logOut();
                } else openModal = true;
              }
            "
            type="button"
            :disabled="authBusy"
            class="hidden sm:inline-flex items-center gap-2 rounded-lg border border-(--lt-border) bg-(--lt-surface) px-4 py-2 text-xs font-semibold text-[#D1D0C5] transition-colors hover:border-[#E2B714]/60 hover:text-[#E2B714] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2B714]"
          >
            <template v-if="user">
              <Icon
                name="lucide:log-out"
                class="h-3.5 w-3.5"
                aria-hidden="true"
              />
              <span>Sign Out</span>
            </template>
            <template v-else>
              <Icon
                name="lucide:log-in"
                class="h-3.5 w-3.5"
                aria-hidden="true"
              />
              <span>{{ authBusy ? "Signing In..." : "Sign In" }}</span>
            </template>
          </button>
          <template #content>
            <div
              class="text-gray-500 max-w-96 mx-auto my-4 md:p-6 p-4 text-left text-sm rounded-xl shadow-[0px_0px_10px_0px] shadow-black/10"
            >
              <h3
                class="font-display text-xl text-center font-bold tracking-tight text-[#E2B714] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2B714] whitespace-nowrap shrink-0"
              >
                LyricType
              </h3>
              <h2
                class="text-3xl font-semibold mb-6 text-center text-[#E2B714]"
              >
                Welcome You Back
              </h2>
              <form @submit.prevent="handleAuthAction" v-if="tab == 'logIn'">
                <input
                  id="email"
                  v-model="data.email"
                  class="w-full bg-transparent border my-3 border-gray-500/30 outline-none rounded-full py-2.5 px-4"
                  type="email"
                  autofocus
                  placeholder="Enter your email"
                  required
                />
                <input
                  id="password"
                  v-model="data.password"
                  class="w-full bg-transparent border mt-1 border-gray-500/30 outline-none rounded-full py-2.5 px-4"
                  type="password"
                  placeholder="Enter your password"
                  required
                />
                <div class="text-right py-4">
                  <a class="text-[#E2B714] underline" href="#"
                    >Forgot Password</a
                  >
                </div>
                <button
                  type="submit"
                  class="w-full mb-3 bg-[#E2B714] py-2.5 rounded-full text-white cursor-pointer"
                >
                  Log In
                </button>
              </form>
              <form @submit.prevent="handleAuthAction" v-else>
                <input
                  id="name"
                  v-model="data.name"
                  class="w-full bg-transparent border my-3 border-gray-500/30 outline-none rounded-full py-2.5 px-4"
                  type="text"
                  autofocus
                  placeholder="Enter your name"
                  required
                />
                <input
                  id="email"
                  v-model="data.email"
                  class="w-full bg-transparent border my-3 border-gray-500/30 outline-none rounded-full py-2.5 px-4"
                  type="email"
                  placeholder="Enter your email"
                  required
                />
                <input
                  id="password"
                  v-model="data.password"
                  class="w-full bg-transparent border mt-1 border-gray-500/30 outline-none rounded-full py-2.5 px-4"
                  type="password"
                  placeholder="Enter your password"
                  required
                />
                <div class="text-right py-4">
                  <a class="text-[#E2B714] underline" href="#"
                    >Forgot Password</a
                  >
                </div>
                <button
                  type="submit"
                  class="w-full mb-3 bg-[#E2B714] py-2.5 rounded-full text-white"
                >
                  Sign Up
                </button>
              </form>
              <p class="text-center mt-4">
                {{
                  tab == "logIn"
                    ? "Don’t have an account yet?"
                    : "You already have an account?"
                }}
                <a
                  @click="tab = tab == 'logIn' ? 'signUp' : 'logIn'"
                  class="text-[#E2B714] underline cursor-pointer select-none"
                  >{{ tab == "logIn" ? "Sign Up" : "Log In" }}</a
                >
              </p>
              <button
                type="button"
                class="w-full flex items-center gap-2 justify-center mt-5 bg-black py-2.5 rounded-full text-white"
              >
                <img
                  class="h-4 w-4"
                  src="https://raw.githubusercontent.com/prebuiltui/prebuiltui/main/assets/login/appleLogo.png"
                  alt="appleLogo"
                />
                Log in with Apple
              </button>
              <button
                type="button"
                class="w-full flex items-center gap-2 justify-center my-3 bg-white border border-gray-500/30 py-2.5 rounded-full text-gray-800"
              >
                <img
                  class="h-4 w-4"
                  src="https://raw.githubusercontent.com/prebuiltui/prebuiltui/main/assets/login/googleFavicon.png"
                  alt="googleFavicon"
                />
                Log in with Apple
              </button>
            </div>
          </template>
        </UModal>

        <button
          type="button"
          :aria-label="
            mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
          "
          :aria-expanded="mobileOpen"
          @click="mobileOpen = !mobileOpen"
          class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-(--lt-border) text-[#D1D0C5] md:hidden"
        >
          <Icon name="lucide:x" v-if="mobileOpen" class="h-5 w-5" />
          <Icon name="lucide:menu" v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <div
      v-if="authError"
      role="status"
      class="border-t border-(--lt-border) bg-(--lt-surface) px-4 py-2 text-center text-xs text-[#E2B714] space-x-10 flex items-start justify-between"
    >
      <p class="text-left">
        {{ authError }}
      </p>
      <div
        @click="authError = ''"
        class="border border-transparent hover:border-[#E2B714] rounded-full flex items-center justify-center cursor-pointer"
      >
        <Icon name="lucide:x" size="24" />
      </div>
    </div>

    <nav
      v-if="mobileOpen"
      aria-label="Mobile navigation"
      class="border-t border-(--lt-border) bg-(--lt-surface) px-4 py-3 md:hidden"
    >
      <div class="flex flex-col gap-1">
        <button
          v-for="item in NAV_ITEMS"
          :key="item.id"
          type="button"
          @click="handleNavClick(item.id)"
          :class="[
            `flex min-h-11 items-center rounded-md px-3 text-left text-sm font-medium`,
            page === item.id
              ? 'bg-[#E2B714]/15 text-[#E2B714]'
              : 'text-[#D1D0C5] hover:bg-white/5',
          ]"
        >
          {{ item.label }}
        </button>
        <button
          type="button"
          :disabled="authBusy"
          @click="handleAuthAction"
          class="mt-1 flex min-h-11 items-center gap-2 rounded-md border border-(--lt-border) px-3 text-sm font-semibold text-[#E2B714]"
        >
          <Icon name="lucide:log-out" v-if="user" class="h-4 w-4" />
          <Icon name="lucide:log-in" v-else class="h-4 w-4" />
          <span>{{
            user ? `Sign Out (${user.displayName})` : "Sign In with Google"
          }}</span>
        </button>
      </div>
    </nav>
  </header>
</template>

<style lang="scss" scoped></style>
