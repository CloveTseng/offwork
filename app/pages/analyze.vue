<script setup>
useSeoMeta({
  title: "分析 | 健康生活 OFFWORK APP",
  ogTitle: "分析 | 健康生活 OFFWORK APP",
});
definePageMeta({
  header: {
    title: "分析",
  },
});

/* ──────────────────────────────────────────────
 * 日期：預設今天，可用左右箭頭或月曆切換，不能選未來
 * ────────────────────────────────────────────── */
const { today, selectedDate, isToday } = usePracticeDate();
// 沿用設計稿的「7/17」格式
const currentDate = computed(
  () => `${selectedDate.value.getMonth() + 1}/${selectedDate.value.getDate()}`,
);

const openModal = ref(false);
const shiftDate = (days) => {
  const next = addDays(selectedDate.value, days);
  if (next <= today.value) selectedDate.value = next;
};
const handleCalendarSelect = (date) => {
  selectedDate.value = date;
  openModal.value = false;
};

/* ──────────────────────────────────────────────
 * 當天的練習摘要（來自存在瀏覽器的練習紀錄）
 * ────────────────────────────────────────────── */
const { records } = usePracticeRecords();
const summary = computed(() => summarizeDay(records.value, selectedDate.value));
const { day, goal } = useDailyJournal(selectedDate);

// 呼吸目標：「我的 → 目標」設定的呼吸時長
const breathingTargetMinutes = ref(DEFAULT_BREATHING_MINUTES);
onMounted(() => {
  breathingTargetMinutes.value = readBreathingTargetMinutes();
});

// 爆發指數與火山君的話：當天有練習就降溫；心情真的低落才說「你似乎壓力很大」
const burstIndex = computed(() => burstIndexOf(summary.value));
const volcanoMessage = computed(() => {
  if (summary.value.hasPractice)
    return "有好好釋放壓力，火山降溫囉，繼續保持～";
  const latestMood = day.value.moods[0];
  if (latestMood && latestMood.score <= 2)
    return "還好嗎？你似乎壓力很大，吼一吼有沒有比較舒服啊～";
  return isToday.value
    ? "今天還沒練習。想吼一吼，還是靜靜喘口氣？"
    : "這天沒有練習紀錄。";
});

// 點進各頁時帶著目前選的日期。呼吸和冥想頁的紀錄在下方，有紀錄時加上 #records 直接捲過去
const dateQuery = computed(() =>
  isToday.value ? "" : "?date=" + toDateParam(selectedDate.value),
);

// 大吼：最大分貝、次數（8 格進度條），超過每日上限標示「過多」
const yellingCard = computed(() => {
  const { yellingCount, yellingPeakDb } = summary.value;
  const url = "/analysis" + dateQuery.value;
  if (!yellingCount) {
    return { id: 1, title: "大吼", comment: "尚無紀錄", url };
  }
  return {
    id: 1,
    title: "大吼",
    // 沒有麥克風或沒開權限時量不到分貝
    data: yellingPeakDb ?? "--",
    unit: "dB",
    comment: "估算最高音量",
    url,
    charts: "progress",
    chartProps: { level: Math.min(YELLING_INDEX_FULL_COUNT, yellingCount) },
    isUpStandard: yellingCount <= YELLING_DAILY_LIMIT,
  };
});

// 呼吸：當天分鐘數 / 目標分鐘數，達標才顯示「尚可」
const breathingCard = computed(() => {
  const { minutes, reached, percentage } = breathingProgress(
    summary.value.breathingSeconds,
    breathingTargetMinutes.value,
  );
  if (!minutes) {
    return {
      id: 4,
      title: "呼吸",
      comment: "尚無紀錄，點一下開始呼吸",
      url: "/find-peace" + dateQuery.value,
    };
  }
  const target = breathingTargetMinutes.value;
  return {
    id: 4,
    title: "呼吸",
    data: minutes,
    unit: `分鐘 / ${target}分鐘`,
    comment: isToday.value ? "今日 / 目標" : "當日 / 目標",
    url: "/find-peace" + dateQuery.value + "#records",
    charts: "doughnut",
    chartProps: {
      percentage,
    },
    isUpStandard: reached ? true : undefined,
  };
});

const meditation = computed(() =>
  practiceDay(records.value, "meditation", selectedDate.value),
);
const analyzeData = computed(() => {
  const suffix = dateQuery.value;
  const { moods, minutes, keywords } = day.value;
  const { sessions, seconds } = meditation.value;
  return [
    yellingCard.value,
    {
      id: 2,
      title: "心情關鍵字",
      url: "/mood" + suffix,
      comment: moods.length ? moods.length + " 筆紀錄" : "尚無紀錄，點一下補登",
      charts: moods.length ? "bubble" : undefined,
      chartProps: { keywords },
    },
    {
      id: 3,
      title: "睡眠",
      url: "/sleep" + suffix,
      data: minutes ? durationText(minutes) : undefined,
      comment: minutes
        ? "目標 " +
          durationText(goal.value) +
          (goal.value
            ? minutes >= goal.value
              ? " ・ 已達標"
              : " ・ 未達標"
            : "")
        : "尚無紀錄，點一下補登",
      charts: minutes && goal.value ? "doughnut" : undefined,
      chartProps: {
        percentage: goal.value
          ? Math.min(100, Math.floor((100 * minutes) / goal.value))
          : 0,
      },
    },
    breathingCard.value,
    {
      id: 5,
      title: "冥想",
      url: "/meditation" + suffix + (seconds ? "#records" : ""),
      data: seconds ? elapsedText(seconds) : undefined,
      unit: seconds ? "分：秒" : undefined,
      comment: seconds
        ? "共 " + sessions.length + " 次"
        : "尚無紀錄，點一下開始冥想",
    },
  ];
});
</script>
<template>
  <ClientOnly>
    <main class="bg-neutral-950 px-4">
      <div class="grid gap-4 py-4 text-white">
        <!-- 日期及日曆 -->
        <LayoutDateNavigation
          :dateText="currentDate"
          :can-go-next="!isToday"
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
        <!-- 爆發指數 -->
        <section>
          <ChartsHalfCircleBar chartTitle="爆發指數" :value="burstIndex" />
        </section>
        <!-- 火山君關心你 -->
        <CardVolcanokun :message="volcanoMessage" />
        <!-- 分析圖卡 -->
        <template v-for="item in analyzeData" :key="item.id">
          <CardAnalyzeCard
            :title="item.title"
            :data="item.data"
            :unit="item.unit"
            :comment="item.comment"
            :url="item.url"
            :charts="item.charts"
            :chartProps="item.chartProps"
            :isUpStandard="item.isUpStandard"
          />
        </template>
      </div>
      <!-- nav -->
      <div class="sticky inset-x-0 bottom-2">
        <LayoutNavBar />
        <LayoutBottomBar class="mt-6.75 mb-2" />
      </div>
    </main>
  </ClientOnly>
</template>
