<script setup lang="ts">
import extra from "~/assets/licenses/extra.json";

definePageMeta({
  header: { title: "開放原始碼授權", backTo: "/support", usePrevious: true },
});
useSeoMeta({ title: "開放原始碼授權 | OFFWORK" });

interface License {
  name: string;
  version?: string;
  identifier?: string;
  text?: string;
}
// 網頁套件的清單由建置工具產生（見 nuxt.config.ts）；字型和手機版的原生函式庫不在裡面，另外列在 extra.json
const licenses = ref<License[]>(extra);
const isFailed = ref(false);
const { buildAssetsDir, buildId } = useRuntimeConfig().app;
onMounted(async () => {
  try {
    const bundled = await $fetch<License[]>(
      `${buildAssetsDir}licenses.json?v=${buildId}`,
    );
    licenses.value = [...bundled, ...extra];
  } catch {
    isFailed.value = true;
  }
});
</script>
<template>
  <main class="space-y-3 px-4 pt-4 pb-12 text-neutral-200">
    <p class="px-1 text-sm text-neutral-300">
      OFFWORK 使用了下列開放原始碼專案，點開可以看授權全文。
    </p>
    <details
      v-for="item in licenses"
      :key="item.name + item.version"
      class="rounded-3xl bg-neutral-900 p-5 font-system"
    >
      <summary class="cursor-pointer wrap-anywhere">
        <span class="font-bold text-white">{{ item.name }}</span>
        <span class="ml-2 text-sm text-neutral-300">{{
          [item.version, item.identifier].filter(Boolean).join(" · ")
        }}</span>
      </summary>
      <p class="mt-3 text-xs wrap-anywhere whitespace-pre-wrap">
        {{ item.text ?? item.identifier }}
      </p>
    </details>
    <p v-if="isFailed" role="alert" class="px-1 text-sm text-neutral-300">
      網頁套件的清單載入失敗，請重新整理再試一次。
    </p>
  </main>
</template>
