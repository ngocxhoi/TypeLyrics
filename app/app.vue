<template>
  <UApp>
    <NuxtLayout>
      <NuxtRouteAnnouncer />
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
const appConfig = useAppConfig();

const { fetchUser, loaded } = useCustomAuth();
await useAsyncData("auth", fetchUser);

useHead({
  titleTemplate: (titleChunk: string | undefined): any => {
    return titleChunk ? `${titleChunk} | ${appConfig.title}` : appConfig.title;
  },
});

const appStore = useAppStore();
const { page } = storeToRefs(appStore);

onMounted(() => {
  const route = useRoute();
  page.value = route.path.replace(/^\//, "") as AppPage;
});

watch(page, (page, oldPage) => {
  if (page == oldPage) return null;
  navigateTo("/" + page);
});
</script>
