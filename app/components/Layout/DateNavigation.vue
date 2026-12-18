<script setup>
defineProps({
  dateText: {
    type: String,
    required: true,
  },
  /** 是否還能往後一段時間（已經在最新的日期時為 false，右箭頭顯示為灰色） */
  canGoNext: {
    type: Boolean,
    default: false,
  },
});
const emits = defineEmits(["openModal", "prev", "next"]);
</script>
<template>
  <section class="flex items-center justify-between">
    <button
      type="button"
      class="rounded-full bg-neutral-900 p-2 text-center transition"
      aria-label="上一個"
      @click="emits('prev')"
    >
      <img
        src="/icons/white-left-arrow.svg"
        width="24"
        height="24"
        alt=""
        loading="lazy"
      />
    </button>
    <button
      type="button"
      class="rounded-full bg-neutral-900 px-4 py-2 text-center text-[14px] leading-relaxed font-bold"
      @click="emits('openModal')"
    >
      <span class="sr-only">選擇日期，目前是</span><span>{{ dateText }}</span>
    </button>
    <button
      type="button"
      class="rounded-full bg-neutral-900 p-2 text-center"
      aria-label="下一個"
      :disabled="!canGoNext"
      @click="emits('next')"
    >
      <!-- 可以往後時用白色箭頭（左箭頭轉 180 度），否則維持設計稿的灰色箭頭 -->
      <img
        v-if="canGoNext"
        src="/icons/white-left-arrow.svg"
        width="24"
        height="24"
        alt=""
        class="rotate-180"
        loading="lazy"
      />
      <img
        v-else
        src="/icons/right-arrow.svg"
        width="24"
        height="24"
        alt=""
        loading="lazy"
      />
    </button>
  </section>
</template>
