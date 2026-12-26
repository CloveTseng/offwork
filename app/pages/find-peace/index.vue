<script setup>
useSeoMeta({
  title: "找回平靜 | 健康生活 OFFWORK APP",
  ogTitle: "找回平靜 | 健康生活 OFFWORK APP",
});

definePageMeta({
  header: {
    backTo: { path: "/", query: { openCeremony: "true" } },
    title: "找回平靜",
  },
});
const { today, selectedDate, isReady } = usePracticeDate();
</script>

<template>
  <!-- 內容不滿一頁時撐滿剩餘高度，讓底部橫杠貼齊畫面底部
       （扣掉 HeaderBar 48px；sm 以上再扣狀態列 56px） -->
  <main
    class="flex min-h-[calc(100%-48px)] flex-col bg-neutral-950 px-4 pt-4 framed:min-h-[calc(100%-104px)]"
  >
    <PeaceTabs />
    <!-- 各種呼吸法連結 -->
    <nav>
      <ul class="space-y-4">
        <li v-for="technique in BREATHING_TECHNIQUES" :key="technique.id">
          <NuxtLink
            :to="`/find-peace/${technique.id}`"
            class="gradient-card-border rounded-4xl"
          >
            <article
              class="flex items-center gap-5 rounded-4xl bg-neutral-900 p-5"
            >
              <img
                :src="technique.image"
                alt=""
                width="360"
                height="301"
                class="w-30"
              />
              <div>
                <h2 class="mb-1 text-md font-bold text-white">
                  {{ technique.name }}
                </h2>
                <p class="text-md text-neutral-300">
                  {{ technique.summary }}
                </p>
              </div>
            </article>
          </NuxtLink>
        </li>
      </ul>
    </nav>
    <PracticeHistory
      v-model="selectedDate"
      class="mt-4"
      type="breathing"
      name="呼吸"
      :items="BREATHING_TECHNIQUES"
      :today="today"
      :is-ready="isReady"
    />
    <div class="sticky bottom-0 mt-auto pt-6.75 pb-2">
      <LayoutBottomBar />
    </div>
  </main>
</template>
