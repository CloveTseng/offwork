<script setup>
definePageMeta({
  shell: { scrollable: false, statusBar: "secondary" },
});

// 依路由參數取得呼吸法；不存在就顯示 404。
// fatal 只在瀏覽器端需要（站內導覽時才會顯示整頁錯誤）；伺服器端本來就會回
// 404 頁，設了 fatal 反而會被記成 request error
const route = useRoute();
const technique = getBreathingTechnique(route.params.technique);
if (!technique) {
  throw createError({
    statusCode: 404,
    statusMessage: "Page Not Found",
    fatal: import.meta.client,
  });
}

useSeoMeta({
  title: `${technique.name} | 健康生活 OFFWORK APP`,
  ogTitle: `${technique.name} | 健康生活 OFFWORK APP`,
});

// 控制 Buttom Sheets (時間設定) 顯示狀態
const showTimeSetting = ref(false);

// 你想呼吸多久？（預設帶入「我的 → 目標」設定的呼吸時長）
const breathingMinutes = ref(DEFAULT_BREATHING_MINUTES);
onMounted(() => {
  breathingMinutes.value = readBreathingTargetMinutes();
});

const goBack = useGoBack(() => "/find-peace");

function selectMinutes(minutes) {
  breathingMinutes.value = minutes;
  showTimeSetting.value = false;
}
</script>

<template>
  <section class="h-full bg-secondary">
    <!-- 返回按鈕 -->
    <button type="button" class="block py-1" @click="goBack">
      <img
        src="/icons/white-left-arrow.svg"
        alt="返回"
        class="h-10 w-12 py-2 pr-2 pl-4 brightness-0"
      />
    </button>
    <!-- 呼吸火山君。矮螢幕限制高度，頭上的雲圈才不會被切掉：圖片上方約 18% 是透明的 -->
    <img
      src="/images/find-peace/calm-breathe/breathing-green-volcano.webp"
      width="1125"
      height="1710"
      alt="呼吸綠色火山君"
      class="pointer-events-none absolute bottom-65 left-1/2 z-0 max-h-[calc((100%-276px)/0.82)] w-full max-w-86 -translate-x-1/2 object-contain object-bottom framed:bottom-71 framed:max-h-[calc((100%-356px)/0.82)]"
    />
    <!-- 漸層裝飾色塊 -->
    <div
      class="absolute bottom-63.75 left-0 z-10 h-50 w-full bg-linear-to-t from-secondary to-secondary/0 framed:bottom-69.75"
    ></div>
    <!-- 呼吸法介紹&時間設定 -->
    <div
      class="absolute bottom-0 left-1/2 z-20 w-full -translate-x-1/2 rounded-t-4xl bg-neutral-950 px-8 pt-8"
    >
      <div class="mb-5">
        <h1 class="mb-2 text-h5 font-bold text-white">{{ technique.name }}</h1>
        <p class="text-sm text-neutral-300">
          {{ technique.description }}
        </p>
      </div>
      <!-- 你想呼吸多久？（開啟時間設定） -->
      <button
        type="button"
        class="mb-5 flex w-full flex-wrap items-center justify-between rounded-3xl bg-neutral px-6 py-5 text-md font-bold text-white"
        @click="showTimeSetting = true"
      >
        你想呼吸多久？
        <span class="flex gap-1 text-alert-success">
          {{ breathingMinutes }} 分鐘
          <img
            src="/icons/green-down-arrow.svg"
            width="24"
            height="24"
            alt=""
          />
        </span>
      </button>
      <!-- 開始按鈕 -->
      <NuxtLink
        :to="{
          path: `/find-peace/${technique.id}/breathing`,
          query: { minutes: breathingMinutes },
        }"
        class="flex w-full items-center justify-center gap-1 rounded-full bg-alert-success py-3 text-center text-md font-bold text-neutral-950"
      >
        <img src="/icons/play-fill.svg" width="25" height="24" alt="" />
        開始
      </NuxtLink>
      <LayoutBottomBar class="mt-6.75 mb-2" />
    </div>
  </section>
  <!-- 時間設定 Bottom Sheet -->
  <LayoutBottomSheet
    v-model="showTimeSetting"
    label="呼吸時長"
    handleMarginBottom="mb-5"
    :threshold="0.3"
    :backdrop-fade="0.6"
  >
    <ul class="text-center text-white">
      <li v-for="minutes in BREATHING_MINUTE_OPTIONS" :key="minutes">
        <button
          type="button"
          class="w-full rounded-xl py-4 text-md font-bold transition hover:text-alert-success"
          :class="{
            'bg-neutral-900 text-alert-success': breathingMinutes === minutes,
          }"
          :aria-pressed="breathingMinutes === minutes"
          @click="selectMinutes(minutes)"
        >
          {{ minutes }} 分鐘
        </button>
      </li>
    </ul>
  </LayoutBottomSheet>
</template>
