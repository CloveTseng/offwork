<script setup lang="ts">
const SEGMENTS = 8;
/** 亮起的格數（0–8） */
const { level } = defineProps<{ level: number }>();
</script>

<template>
  <div class="flex h-15 w-24.5 items-center justify-center gap-1.5">
    <span
      v-for="segment in SEGMENTS"
      :key="segment"
      class="h-6 w-1.75 rounded-full"
      :class="segment <= level ? 'bg-[#F15A3C]' : 'bg-[#44434A]'"
    ></span>
  </div>
</template>
