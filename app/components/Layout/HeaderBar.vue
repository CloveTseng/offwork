<script setup>
defineProps({
  backTo: { type: [String, Object], default: null },
  title: { type: String, required: true },
});
</script>

<template>
  <h1 class="relative py-2.5 text-center text-xl font-bold">
    <NuxtLink
      v-if="backTo"
      :to="backTo"
      class="absolute top-1/2 left-0 -translate-y-1/2 py-2 pr-2 pl-4"
      aria-label="返回上一頁"
    >
      <img src="/icons/white-left-arrow.svg" width="24" height="24" alt="" />
    </NuxtLink>

    {{ title }}
  </h1>
</template>
