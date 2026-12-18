<script setup lang="ts">
import {
  ChartsBubbleChart,
  ChartsDoughnutChart,
  ChartsProgressBar,
} from "#components";

const CHARTS = {
  doughnut: ChartsDoughnutChart,
  progress: ChartsProgressBar,
  bubble: ChartsBubbleChart,
};

const { charts, isUpStandard = undefined } = defineProps<{
  title: string;
  url: string;
  comment: string;
  /** 數字，或量不到時的 "--" */
  data?: number | string;
  unit?: string;
  charts?: keyof typeof CHARTS;
  /** 傳給圖表元件的 props（例如 { percentage: 60 }） */
  chartProps?: Record<string, unknown>;
  isUpStandard?: boolean;
}>();
const chart = computed(() => charts && CHARTS[charts]);
</script>

<template>
  <NuxtLink
    :to="url"
    class="gradient-card-border block min-w-34 rounded-4xl bg-neutral-900 px-6 py-5 active:bg-neutral-1000"
  >
    <div class="mb-3 flex items-center justify-between">
      <div class="flex items-center">
        <h2 class="text-xl font-bold text-white">{{ title }}</h2>
        <div v-if="isUpStandard !== undefined" class="ms-4 flex items-center">
          <div
            class="me-1 size-2.5 rounded-full"
            :class="isUpStandard ? 'bg-alert-success' : 'bg-accent'"
          ></div>
          <p
            class="text-sm leading-[1.6] font-bold"
            :class="isUpStandard ? 'text-alert-success' : 'text-accent'"
          >
            {{ isUpStandard ? "尚可" : "過多" }}
          </p>
        </div>
      </div>
      <img
        src="/icons/white-right-arrow.svg"
        width="8"
        height="13"
        alt=""
        class="mx-2 my-1.5"
      />
    </div>
    <div
      class="justify-between"
      :class="charts === 'bubble' ? 'block' : 'flex'"
    >
      <div>
        <div v-if="data !== undefined" class="flex">
          <p class="text-h5 font-bold">{{ data }}</p>
          <p class="ms-1 mt-3 text-xs">{{ unit }}</p>
        </div>
        <p class="text-xs text-neutral-300">{{ comment }}</p>
      </div>
      <component :is="chart" v-if="chart" v-bind="chartProps" />
    </div>
  </NuxtLink>
</template>
