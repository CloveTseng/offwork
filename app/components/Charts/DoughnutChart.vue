<script setup lang="ts">
/** 完成的比例（0–100） */
const { percentage } = defineProps<{ percentage: number }>();
const gradientId = useId();
</script>

<template>
  <svg
    class="size-15"
    viewBox="0 0 60 60"
    fill="none"
    stroke-width="10"
    aria-hidden="true"
  >
    <linearGradient
      :id="gradientId"
      x2="60"
      y2="60"
      gradientUnits="userSpaceOnUse"
    >
      <stop stop-color="#A3CC44" stop-opacity="0.3" />
      <stop offset="1" stop-color="#A4CD44" />
    </linearGradient>
    <circle cx="30" cy="30" r="25" stroke="#44434A" />
    <!-- 0 也畫的話，圓頭會變成一個點 -->
    <circle
      v-if="percentage"
      cx="30"
      cy="30"
      r="25"
      :stroke="`url(#${gradientId})`"
      stroke-linecap="round"
      pathLength="100"
      :stroke-dasharray="`${percentage} 100`"
    />
  </svg>
</template>
