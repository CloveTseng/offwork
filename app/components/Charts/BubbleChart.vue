<script setup lang="ts">
defineProps<{ keywords: { word: string; count: number }[] }>();
</script>
<template>
  <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
    <span
      v-for="({ word, count }, i) in keywords"
      :key="word"
      class="grid max-w-full place-content-center rounded-full px-3 text-center font-system font-bold break-all text-neutral-950"
      :class="
        i === 0
          ? 'min-h-20 min-w-20 bg-primary text-lg'
          : i < 3
            ? 'min-h-16 min-w-16 bg-primary-300 text-sm'
            : 'min-h-12 min-w-12 bg-secondary-300 text-xs'
      "
      >{{ word }}<small v-if="count > 1">×{{ count }}</small></span
    >
  </div>
</template>
