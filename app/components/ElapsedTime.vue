<script setup lang="ts">
const { seconds } = defineProps<{ seconds: number }>();
const minutes = computed(() => Math.floor(seconds / 60));
</script>

<template>
  <p class="flex gap-1 text-h5 font-bold text-alert-success">
    <span v-if="minutes" class="flex items-end gap-0.5">
      {{ minutes }}
      <span class="pb-0.5 text-xs font-normal">分</span>
    </span>
    <span class="flex items-end gap-0.5">
      {{ seconds % 60 }}
      <span class="pb-0.5 text-xs font-normal">秒</span>
    </span>
  </p>
</template>
