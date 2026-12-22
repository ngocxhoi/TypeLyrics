<script setup lang="ts"></script>

<template>
  <UContainer>
    <LayoutTopBar />
    <slot />
    <footer
      className="border-t border-(--lt-border) px-4 py-6 text-center text-xs text-[#646669] sm:px-6"
    >
      <div
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4"
      >
        <span>LyricType · Music-synchronized typing practice</span>
        <span>Embedded playback via official YouTube IFrame Player API</span>
      </div>
    </footer>
  </UContainer>
</template>

<style lang="scss" scoped></style>
