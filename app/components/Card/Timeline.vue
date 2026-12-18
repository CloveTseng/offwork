<script setup lang="ts">
const {
  activeView = "day",
  slots = [],
  dayLabel = "今天",
} = defineProps<{
  activeView?: AnalysisView;
  /** 有大吼的時段 [欄, 小時(0–23), 次數]，由 summarizeYelling 算出 */
  slots?: YellingSummary["slots"];
  /** 日檢視時欄位下方的文字（今天，或其他日期） */
  dayLabel?: string;
}>();

// 各檢視的欄位：日 1 欄、週 7 欄（日～六）、月 5 欄（每 7 天一欄）、年 12 欄（1～12 月）
const columns = computed(
  () =>
    ({
      day: [dayLabel],
      week: ["日", "一", "二", "三", "四", "五", "六"],
      month: ["1", "8", "15", "22", "29"],
      year: Array.from({ length: 12 }, (_, i) => String(i + 1)),
    })[activeView],
);
const HOUR_LABELS = [0, 6, 12, 18, 24];
// 級距 0～3 的顏色，圖例與格子共用
const LEVEL_COLORS = [
  "bg-neutral-850",
  "bg-primary/30",
  "bg-primary/70",
  "bg-primary",
];

const cells = computed(() => {
  const countOf = new Map(
    slots.map(([column, hour, count]) => [`${column},${hour}`, count]),
  );
  return Array.from({ length: 24 }, (_, hour) =>
    columns.value.map((_, column) =>
      yellingCountLevel(activeView, countOf.get(`${column},${hour}`) ?? 0),
    ),
  ).flat();
});

// 圖例文字直接由級距算出，調整級距時才不會對不上
const legend = computed(() => {
  const [low, mid, high] = YELLING_COUNT_STEPS[activeView];
  return [`${low}-${mid - 1} 次`, `${mid}-${high - 1} 次`, `${high} 次以上`];
});

const description = computed(() => {
  const countByHour = new Map<number, number>();
  for (const [, hour, count] of slots)
    countByHour.set(hour, (countByHour.get(hour) ?? 0) + count);
  const busiest = [...countByHour].sort((a, b) => b[1] - a[1])[0];
  return busiest
    ? `大吼時段圖，${busiest[0]} 點最多，共 ${busiest[1]} 次`
    : "大吼時段圖，沒有紀錄";
});
</script>

<template>
  <div
    class="gradient-card-border rounded-4xl bg-neutral-900 px-6 py-5 text-[11px]"
  >
    <h2 class="text-xl font-bold text-white">大吼時段</h2>
    <div role="img" :aria-label="description" class="mt-5 flex gap-2 pb-6">
      <!-- 每個時段高 6px、間隔 2px；刻度文字對齊該時段的中線 -->
      <div class="relative w-8 shrink-0 text-right leading-none">
        <span
          v-for="hour in HOUR_LABELS"
          :key="hour"
          class="absolute right-0 -translate-y-1/2"
          :style="{ top: `${hour * 8 + 3}px` }"
          >{{ hour }}:00</span
        >
      </div>
      <div
        class="relative grid flex-1 auto-rows-[6px] gap-0.5"
        :style="{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }"
      >
        <span
          v-for="(level, index) in cells"
          :key="index"
          class="rounded-xs"
          :class="LEVEL_COLORS[level]"
        ></span>
        <span
          v-for="(label, index) in columns"
          :key="index"
          class="pt-2.5 text-center leading-none"
          >{{ label }}</span
        >
      </div>
    </div>
    <ul class="flex items-center justify-end gap-4 text-neutral-300">
      <li
        v-for="(label, index) in legend"
        :key="label"
        class="flex items-center gap-1"
      >
        <span class="size-3 rounded-xs" :class="LEVEL_COLORS[index + 1]"></span>
        {{ label }}
      </li>
    </ul>
  </div>
</template>
