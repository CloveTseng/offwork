<script setup lang="ts">
defineProps<{
  dataCard: { title: string; data: string | number; unit: string }[];
}>();
</script>

<template>
  <section class="grid grid-cols-2 gap-2">
    <div
      v-for="data in dataCard"
      :key="data.title"
      class="gradient-card-border rounded-4xl bg-neutral-900 px-6 py-5"
    >
      <p class="text-xs text-neutral-300">{{ data.title }}</p>
      <div class="flex items-end">
        <p class="text-h5 font-bold">{{ data.data }}</p>
        <p class="ps-1 text-xs">{{ data.unit }}</p>
      </div>
    </div>
  </section>
</template>
