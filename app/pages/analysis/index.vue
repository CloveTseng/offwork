<script setup lang="ts">
usePageTitle("大吼分析");
const views: { key: AnalysisView; label: string }[] = [
  { key: "day", label: "日" },
  { key: "week", label: "週" },
  { key: "month", label: "月" },
  { key: "year", label: "年" },
];
const openModal = ref(false);
const activeViewKey = ref<AnalysisView>("day");

/* ──────────────────────────────────────────────
 * 日期：預設今天；從分析總覽點進來時沿用該頁選的日期（?date=YYYY-MM-DD）。
 * 左右箭頭依目前檢視一次移動一天／一週／一個月／一年，不能移到未來
 * ────────────────────────────────────────────── */
const { today, selectedDate, isToday } = usePracticeDate();
const backTo = computed(() => ({
  path: "/analyze",
  query: isToday.value ? {} : { date: toDateParam(selectedDate.value) },
}));

// 日期列文字，格式沿用設計稿（07/17、07/13 - 07/19、2025/07、2024/08 - 2025/07）
const currentDate = computed(() =>
  formatViewLabel(activeViewKey.value, selectedDate.value),
);
const canGoNext = computed(() => {
  const next = shiftViewDate(activeViewKey.value, selectedDate.value, 1);
  return getViewRange(activeViewKey.value, next).start <= today.value;
});
const shiftDate = (step: 1 | -1) => {
  if (step > 0 && !canGoNext.value) return;
  const next = shiftViewDate(activeViewKey.value, selectedDate.value, step);
  selectedDate.value = next > today.value ? today.value : next;
};
const handleCalendarSelect = (date: Date) => {
  selectedDate.value = date;
  openModal.value = false;
};

/* ──────────────────────────────────────────────
 * 大吼統計（來自存在瀏覽器的練習紀錄）
 * ────────────────────────────────────────────── */
const { records } = usePracticeRecords();
const summary = computed(() =>
  summarizeYelling(records.value, activeViewKey.value, selectedDate.value),
);
const dataCard = computed(() => [
  {
    title: "估算最高音量",
    // 沒有大吼，或都沒有收到麥克風音量時沒有數值
    data: summary.value.peakDb ?? "--",
    unit: "dB",
  },
  {
    title: "累積次數",
    data: summary.value.count,
    unit: "次",
  },
]);
</script>
<template>
  <main>
    <div class="sticky top-0 z-50 framed:top-14">
      <!-- 功能列 -->
      <section
        class="flex items-center justify-between bg-neutral-950/80 px-4 py-2.5 backdrop-blur-lg"
      >
        <NuxtLink :to="backTo">
          <img
            src="/icons/my/arrow-left-s-line.svg"
            width="24"
            height="24"
            alt="返回"
        /></NuxtLink>

        <h1 class="text-xl font-bold text-white">大吼</h1>
        <div class="size-6"></div>
      </section>
      <!-- 視圖切換 -->
      <div class="inset-x-0 pt-4">
        <CommonViewSwitcher v-model="activeViewKey" :views="views" />
      </div>
    </div>
    <!-- 日期與統計都依使用者的當地時間與瀏覽器裡的紀錄計算，只在瀏覽器端渲染 -->
    <ClientOnly>
      <div class="grid gap-4 p-4 text-white">
        <!-- 日期及日曆 -->
        <LayoutDateNavigation
          :dateText="currentDate"
          :can-go-next="canGoNext"
          @open-modal="openModal = true"
          @prev="shiftDate(-1)"
          @next="shiftDate(1)"
        />
        <CommonModal v-model:show="openModal" label="選擇日期">
          <CommonCalendar
            :selected="selectedDate"
            :max="today"
            @select-day="handleCalendarSelect"
          />
        </CommonModal>
        <!-- 大吼指數 -->
        <ChartsHalfCircleBar chartTitle="大吼指數" :value="summary.index" />
        <!-- 綠色火山君 -->
        <CardVolcanokun
          v-if="activeViewKey !== 'day'"
          :message="
            summary.count
              ? `這段時間吼了 ${summary.count} 次，有沒有比較舒服啊～`
              : '這段時間還沒有大吼紀錄。'
          "
        />
        <!-- 數據 -->
        <CardDataCard :dataCard="dataCard" />
        <!-- 大吼時段 -->
        <section>
          <CardTimeline
            :activeView="activeViewKey"
            :slots="summary.slots"
            :dayLabel="isToday ? '今天' : currentDate"
          />
        </section>
        <!-- nav -->
        <div class="sticky inset-x-0 bottom-2">
          <LayoutBottomBar class="mt-6.75 mb-2" />
        </div>
      </div>
    </ClientOnly>
  </main>
</template>
