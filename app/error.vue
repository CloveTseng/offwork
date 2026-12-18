<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{ error: NuxtError }>();
const { statusCode } = props.error;

const screen =
  statusCode === 404
    ? {
        title: "找不到這個頁面",
        message: "網址可能打錯了，或這個頁面已經移除。",
        action: "回到首頁",
      }
    : statusCode === 503
      ? {
          title: "打不開紀錄",
          message: "無法開啟本機資料庫，請重新啟動 OFFWORK。",
          action: "再試一次",
        }
      : {
          title: "出了點問題",
          message: "請再試一次。還是不行的話，重新開啟 OFFWORK。",
          action: "再試一次",
        };

useSeoMeta({ title: `${screen.title} | OFFWORK`, robots: "noindex" });

function recover() {
  if (statusCode === 404) void clearError({ redirect: "/" });
  else window.location.reload();
}
</script>

<template>
  <main
    class="error-page flex min-h-dvh flex-col items-center justify-center bg-neutral-950 px-8 py-10 text-center text-white"
  >
    <img
      src="/images/home/normal-circle.webp"
      width="240"
      height="240"
      alt=""
      class="mb-6 size-32"
    />
    <h1 class="mb-2 text-xl font-bold">{{ screen.title }}</h1>
    <p class="mb-8 text-md text-neutral-300">{{ screen.message }}</p>
    <button
      type="button"
      class="w-full max-w-72 rounded-full bg-primary py-3 font-bold text-neutral-950"
      @click="recover"
    >
      {{ screen.action }}
    </button>
  </main>
</template>

<style scoped>
.error-page {
  font-family: "Noto Sans TC", sans-serif;
}
</style>
