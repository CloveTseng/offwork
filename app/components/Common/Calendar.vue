<script setup lang="ts">
const { selected, max = new Date() } = defineProps<{
  /** 目前選取的日期 */
  selected: Date;
  /** 可以選的最後一天（通常是今天）；之後的日期顯示為灰色且不能點 */
  max?: Date;
}>();
const emit = defineEmits<{ selectDay: [day: Date] }>();

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

const firstDayOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);
const formatMonth = (date: Date) =>
  `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;

// 目前顯示的月份（以該月 1 日表示）；選取的日期改變時跳到它所在的月份
const viewMonth = ref(firstDayOfMonth(selected));
watch(
  () => selected,
  (date) => {
    viewMonth.value = firstDayOfMonth(date);
  },
);

const days = computed(() => {
  const year = viewMonth.value.getFullYear();
  const month = viewMonth.value.getMonth();
  return Array.from(
    { length: new Date(year, month + 1, 0).getDate() },
    (_, i) => new Date(year, month, i + 1),
  );
});

const isSelectable = (day: Date) => startOfDay(day) <= startOfDay(max);
const canGoNextMonth = computed(
  () => addMonths(viewMonth.value, 1) <= startOfDay(max),
);
const changeMonth = (step: 1 | -1) => {
  viewMonth.value = addMonths(viewMonth.value, step);
};
</script>

<template>
  <div class="w-85 max-w-[calc(100vw-16px)] bg-[#242426] p-4">
    <div class="flex items-center justify-between">
      <p class="py-1 text-[17px] font-semibold text-white" aria-live="polite">
        {{ formatMonth(viewMonth) }}
      </p>
      <div class="flex items-center gap-7">
        <button type="button" aria-label="上個月" @click="changeMonth(-1)">
          <img src="/icons/analyze/green-previous.svg" alt="" class="p-1" />
        </button>
        <button
          type="button"
          class="disabled:opacity-40"
          aria-label="下個月"
          :disabled="!canGoNextMonth"
          @click="changeMonth(1)"
        >
          <img src="/icons/analyze/green-next.svg" alt="" class="p-1" />
        </button>
      </div>
    </div>
    <div class="grid grid-cols-7 justify-items-center gap-y-2">
      <span
        v-for="weekday in WEEKDAYS"
        :key="weekday"
        class="leading-snug font-semibold text-[#EBEBF58C]"
        aria-hidden="true"
      >
        {{ weekday }}
      </span>
      <button
        v-for="(day, index) in days"
        :key="day.getTime()"
        type="button"
        class="grid aspect-square w-full max-w-11 place-items-center rounded-full text-xl leading-5"
        :class="
          isSameDay(day, selected)
            ? 'bg-[#A4CD441F] text-primary'
            : isSelectable(day)
              ? 'text-white'
              : 'text-[#EBEBF58C]'
        "
        :style="index === 0 ? { gridColumnStart: day.getDay() + 1 } : undefined"
        :aria-label="`${day.getMonth() + 1} 月 ${day.getDate()} 日`"
        :aria-current="isSameDay(day, selected) ? 'date' : undefined"
        :disabled="!isSelectable(day)"
        @click="emit('selectDay', day)"
      >
        {{ day.getDate() }}
      </button>
    </div>
  </div>
</template>
