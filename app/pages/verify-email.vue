<script setup lang="ts">
const route = useRoute();
const status = ref<"pending" | "ok" | "error">("pending");
const message = ref("");
const { page } = storeToRefs(useAppStore());
const { fetchUser } = useCustomAuth();

onMounted(async () => {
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
  await $fetch("/api/auth/resend-verification", {
    method: "POST",
    body: { email: email.value },
  });
  resendDone.value = true;
  await fetchUser();
}

async function handleNavigate() {
  page.value = "home";
}
</script>

<template>
  <div>
    <p v-if="status === 'pending'">Đang xác minh...</p>

    <template v-else-if="status === 'ok'">
      <p>
        Email đã được xác minh.
        <a @click="handleNavigate()">Quay về trang chủ</a>
      </p>
    </template>

    <template v-else>
      <p>{{ message }}</p>
      <form v-if="!resendDone" @submit.prevent="resend">
        <input
          v-model="email"
          type="email"
          placeholder="Email của bạn"
          required
        />
        <button type="submit">Gửi lại email xác minh</button>
      </form>
      <p v-else>
        Nếu email tồn tại và chưa xác minh, bạn sẽ nhận được mail mới.
      </p>
    </template>
  </div>
</template>
