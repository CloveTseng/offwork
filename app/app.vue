<script setup lang="ts">
const storageError = ref(false);
function warn() {
  storageError.value = true;
}
onMounted(() => window.addEventListener("offwork:storage-error", warn));
onUnmounted(() => window.removeEventListener("offwork:storage-error", warn));
</script>

<template>
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <div
      v-if="storageError"
      role="alert"
      class="fixed inset-x-0 top-0 z-[200] mx-auto max-w-sm bg-white p-3 text-sm text-neutral-950"
    >
      無法儲存資料，重新整理後可能會遺失這次的變更。<button
        class="ml-2 font-bold"
        @click="storageError = false"
      >
        關閉
      </button>
    </div>
    <NuxtPage />
  </NuxtLayout>
</template>
