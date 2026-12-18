<script setup lang="ts">
// 同一個網站也能從 vercel.app 的網址打開，標明正式網址，搜尋引擎才不會當成兩個站
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/$/, "");
const route = useRoute();
const pageUrl = computed(() => siteUrl + route.path);
useHead({ link: [{ rel: "canonical", href: pageUrl }] });
useSeoMeta({ ogUrl: pageUrl });

const storageError = ref(false);
function warn() {
  storageError.value = true;
}
// 另一個分頁清除全部資料時，這個分頁寫到一半的草稿也要清掉
const clearDrafts = useClearDrafts();
function syncClear(event: StorageEvent) {
  if (event.key === null) clearDrafts();
}
onMounted(() => {
  window.addEventListener("offwork:storage-error", warn);
  window.addEventListener("storage", syncClear);
});
onUnmounted(() => {
  window.removeEventListener("offwork:storage-error", warn);
  window.removeEventListener("storage", syncClear);
});
</script>

<template>
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </NuxtLayout>
  <!-- 放在版面外面：開著視窗時頁面內容會鎖住，這則警告仍要看得到、關得掉 -->
  <div
    v-if="storageError"
    role="alert"
    class="fixed inset-x-0 top-0 z-200 mx-auto max-w-sm bg-white p-3 pt-[max(12px,env(safe-area-inset-top))] text-sm text-neutral-950"
  >
    無法儲存資料，重新整理後可能會遺失這次的變更。<button
      class="ml-2 font-bold"
      @click="storageError = false"
    >
      關閉
    </button>
  </div>
</template>
