<script setup lang="ts">
definePageMeta({
  header: { title: "使用說明與支援", backTo: "/my", usePrevious: true },
});
usePageTitle("使用說明與支援");
const help = [
  [
    "換了裝置，為什麼看不到紀錄？",
    "紀錄只存在原本的瀏覽器或 App 裡。換裝置、清除網站資料或刪除 App 前，先到「我的 → 資料備份」匯出，再到新裝置的同一頁匯入。網頁版和手機版的備份檔可以互通。",
  ],
  [
    "匯入備份會蓋掉現在的紀錄嗎？",
    "不會。匯入只加入這台裝置沒有的紀錄，也只補上還沒設定過的目標和提醒。想完全換成備份的內容，先清除全部資料再匯入。",
  ],
  [
    "怎麼補登跨夜睡眠？",
    "在首頁點「睡眠」，新增紀錄時選起床那一天。入睡時間比起床時間晚，就會算成前一晚。",
  ],
  [
    "為什麼沒有收到提醒？",
    "網頁版要開著網頁並允許瀏覽器通知。手機瀏覽器不支援，或想在關掉網頁後也收到，請到「我的 → 通知」開啟提醒、選擇星期，再點「加入行事曆」。手機版請到「我的 → 通知」開啟提醒、選擇星期，再檢查系統通知權限和專注模式。出國換了時區，打開一次 App 就會改用當地時間。",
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
