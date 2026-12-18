<script setup lang="ts">
definePageMeta({ header: { title: "使用說明與支援", backTo: "/my" } });
useSeoMeta({ title: "使用說明與支援 | OFFWORK" });
const help = [
  [
    "換了裝置，為什麼看不到紀錄？",
    "紀錄只存在原本的瀏覽器或 App 裡。換裝置、清除網站資料或刪除 App 前，請先自行保留重要內容。",
  ],
  [
    "怎麼補登跨夜睡眠？",
    "在首頁點「睡眠」，新增紀錄時選起床那一天。入睡時間比起床時間晚，就會算成前一晚。",
  ],
  [
    "為什麼沒有收到提醒？",
    "網頁版只能保存設定。手機版請到「我的 → 通知」開啟提醒、選擇星期，再檢查系統通知權限和專注模式。",
  ],
  [
    "大吼練習沒有音量數字？",
    "先確認麥克風權限。如果沒開啟權限，仍可計時。不同裝置的估算值可能不同，請勿當作專業分貝計。",
  ],
  [
    "如何刪除筆記？",
    "在心情或睡眠頁選日期，找到那筆紀錄後點「編輯」清空筆記，或點「刪除」移除整筆。",
  ],
];
</script>
<template>
  <main class="space-y-4 px-4 py-5 text-neutral-200">
    <section
      v-for="[question, answer] in help"
      :key="question"
      class="gradient-card-border rounded-3xl bg-neutral-900 p-5"
    >
      <h2 class="mb-2 font-bold text-white">{{ question }}</h2>
      <p>{{ answer }}</p>
    </section>
    <SupportContact />
    <NuxtLink class="block text-primary" to="/privacy">隱私權政策 ›</NuxtLink>
    <NuxtLink class="block pb-8 text-primary" to="/licenses"
      >開放原始碼授權 ›</NuxtLink
    >
  </main>
</template>
