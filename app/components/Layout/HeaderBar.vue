<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

const { backTo = null, usePrevious = false } = defineProps<{
  backTo?: RouteLocationRaw | null;
  title: string;
  /** 從好幾個地方都能進來的頁面：回到剛才那一頁，沒有才去 backTo */
  usePrevious?: boolean;
}>();
const goBack = useGoBack(() => backTo ?? "/");
// 從分析頁或「我的」點進來看紀錄（#records）時，也要回到那一頁。
// 預先產生的頁面不知道 #records，掛載後才能判斷
const route = useRoute();
const isMounted = ref(false);
onMounted(() => {
  isMounted.value = true;
});
const isPrevious = computed(
  () => usePrevious || (isMounted.value && route.hash === "#records"),
);
</script>

<template>
  <h1 class="relative py-2.5 text-center text-xl font-bold">
    <button
      v-if="isPrevious"
      type="button"
      class="absolute top-1/2 left-0 -translate-y-1/2 py-2 pr-2 pl-4"
      aria-label="返回上一頁"
      @click="goBack"
    >
      <img src="/icons/white-left-arrow.svg" width="24" height="24" alt="" />
    </button>
    <NuxtLink
      v-else-if="backTo"
      :to="backTo"
      class="absolute top-1/2 left-0 -translate-y-1/2 py-2 pr-2 pl-4"
      aria-label="返回上一頁"
    >
      <img src="/icons/white-left-arrow.svg" width="24" height="24" alt="" />
    </NuxtLink>

    {{ title }}
  </h1>
</template>
