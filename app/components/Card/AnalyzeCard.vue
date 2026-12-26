<script setup lang="ts">
import type { AnalyzeItem } from "~/types/analyze";

const { chart, isUpStandard = undefined } = defineProps<AnalyzeItem>();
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
            :class="isUpStandard ? 'text-alert-success' : 'text-orange-300'"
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
      :class="chart?.type === 'bubble' ? 'block' : 'flex'"
    >
      <div>
        <div v-if="data !== undefined" class="flex">
          <p class="text-h5 font-bold">{{ data }}</p>
          <p class="ms-1 mt-3 text-xs">{{ unit }}</p>
        </div>
        <p class="text-xs text-neutral-300">{{ comment }}</p>
      </div>
      <ChartsDoughnutChart
        v-if="chart?.type === 'doughnut'"
        :percentage="chart.percentage"
      />
      <ChartsProgressBar
        v-else-if="chart?.type === 'progress'"
        :level="chart.level"
      />
      <ChartsBubbleChart
        v-else-if="chart?.type === 'bubble'"
        :keywords="chart.keywords"
      />
    </div>
  </NuxtLink>
</template>
