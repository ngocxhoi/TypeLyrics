<script setup lang="ts">
const route = useRoute();
const status = ref<"pending" | "ok" | "error">("pending");
const message = ref("");
const { page, user } = storeToRefs(useAppStore());
const { fetchUser } = useCustomAuth();
const resending = ref(false);
const resendError = ref("");

onMounted(async () => {
  if (user.value) return (page.value = "home");
  const token = String(route.query.token ?? "");
  if (!token) {
    status.value = "error";
    message.value = "Link không hợp lệ.";
    return;
  }
  try {
    await $fetch("/api/auth/verify-email", { method: "POST", body: { token } });
    status.value = "ok";
    page.value = "home";
    navigateTo("home");
  } catch (err: any) {
    status.value = "error";
    message.value = err?.data?.statusMessage ?? "Xác minh thất bại.";
  }
});

const email = ref("");
const resendDone = ref(false);

async function resend() {
  try {
    resending.value = true;
    await $fetch("/api/auth/resend-verification", {
      method: "POST",
      body: { email: email.value },
    });
  } catch (error: any) {
    resendError.value = error?.data?.statusMessage ?? "Xác minh thất bại.";
  } finally {
    resendDone.value = true;
    await fetchUser();
    resending.value = false;
  }
}

async function handleNavigate() {
  page.value = "home";
}
</script>

<template>
  <main
    class="flex min-h-[80vh] items-center justify-center bg-neutral-950 px-4 py-12 font-sans text-neutral-100 antialiased"
  >
    <div class="w-full max-w-md">
      <p
        class="mb-6 text-center text-xs font-medium uppercase tracking-[0.3em] text-amber-400"
      >
        TypeLyrics
      </p>

      <section
        class="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-8 text-center shadow-2xl shadow-black/40 backdrop-blur"
        aria-live="polite"
      >
        <!-- Đang xử lý -->
        <template v-if="status === 'pending'">
          <div
            class="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-neutral-700 border-t-amber-400 motion-reduce:animate-none"
            aria-hidden="true"
          />
          <h1 class="mt-6 text-xl font-semibold">Đang xác minh email</h1>
          <p class="mt-2 text-sm text-neutral-400">
            Vui lòng chờ trong giây lát...
          </p>
        </template>

        <!-- Thành công -->
        <template v-else-if="status === 'ok'">
          <div
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/15 text-2xl font-bold text-amber-400 ring-1 ring-amber-400/30"
            aria-hidden="true"
          >
            ✓
          </div>
          <h1 class="mt-6 text-xl font-semibold">Email đã được xác minh</h1>
          <p class="mt-2 text-sm text-neutral-400">
            Tài khoản của bạn đã sẵn sàng sử dụng.
          </p>
          <button
            type="button"
            class="mt-8 w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-neutral-950 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900"
            @click="handleNavigate"
          >
            Quay về trang chủ
          </button>
        </template>

        <!-- Lỗi -->
        <template v-else>
          <div
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-2xl font-bold text-rose-400 ring-1 ring-rose-500/30"
            aria-hidden="true"
          >
            !
          </div>
          <h1 class="mt-6 text-xl font-semibold">Không thể xác minh</h1>
          <p class="mt-2 text-sm text-neutral-400">{{ message }}</p>

          <form
            v-if="!resendDone"
            class="mt-8 space-y-3 text-left"
            @submit.prevent="resend"
          >
            <label for="verify-email" class="block text-sm text-neutral-300">
              Nhập email để nhận lại link xác minh
            </label>
            <input
              id="verify-email"
              v-model="email"
              type="email"
              placeholder="Email của bạn"
              autocomplete="email"
              required
              :disabled="resending"
              class="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-neutral-100 placeholder-neutral-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 disabled:opacity-60"
            />
            <p v-if="resendError" role="alert" class="text-sm text-rose-400">
              {{ resendError }}
            </p>
            <button
              type="submit"
              :disabled="resending"
              class="w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-neutral-950 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ resending ? "Đang gửi..." : "Gửi lại email xác minh" }}
            </button>
          </form>

          <p
            v-else
            role="status"
            class="mt-8 rounded-lg border border-amber-400/20 bg-amber-400/10 p-4 text-left text-sm leading-relaxed text-amber-100"
          >
            Nếu email tồn tại và chưa được xác minh, bạn sẽ nhận được email mới.
            Hãy kiểm tra cả thư mục spam.
          </p>
        </template>
      </section>
    </div>
  </main>
</template>
