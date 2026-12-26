<script setup lang="ts">
usePageTitle("首頁");

definePageMeta({
  shell: {
    scrollable: false,
    statusBar: "secondary",
    bottomColor: "#49B3DD",
  },
});

const { bedtime } = useBedtime();
// 最快會響的下班提醒；還沒開啟時引導去設定
const reminderLabel = ref("設定下班提醒");
onMounted(() => {
  const next = nextReminder(
    readReminders().filter((r) => r.type === "下班儀式"),
    new Date(),
  );
  if (next)
    reminderLabel.value = "下班儀式｜" + reminderTimeText(next.reminder);
});

// 三個底部面板：下班儀式，以及大吼、呼吸結束後的「舒服點了嗎？」「平靜點了嗎？」
const showCeremonyNav = useQueryFlag("openCeremony");
const showFeelingBetter = useQueryFlag("openFeelingBetter");
const showFeelingCalm = useQueryFlag("openFeelingCalm");

// 今天是否已經做過練習（大吼、呼吸或冥想）：決定火山君的顏色、標語與爆發指數。
// 來自存在瀏覽器的練習紀錄，所以關掉分頁再回來仍然記得，隔天會重新開始
const todaySummary = useTodaySummary();
// 讀到紀錄前先不顯示火山君與標語，已經練習過的人才不會先看到「悶燒中」閃一下
const { isLoaded } = usePracticeRecords();
const isRelieved = computed(() => todaySummary.value.hasPractice);

// 剛結束的練習，練習頁離開前存在 sessionStorage
const yellingElapsedSec = ref(0);
const breathingElapsedSec = ref(0);
// 沒有麥克風或沒開權限時沒有數值，顯示「--」
const yellingPeakDb = ref<number | null>(null);
function readSessionNumber(key: string) {
  const value = parseInt(sessionStore.read(key) ?? "", 10);
  return Number.isFinite(value) ? value : null;
}
watch([showFeelingBetter, showFeelingCalm], () => {
  yellingElapsedSec.value = readSessionNumber("yellingTimeElapsed") ?? 0;
  yellingPeakDb.value = readSessionNumber("yellingPeakDb");
  breathingElapsedSec.value = readSessionNumber("breathingTimeElapsed") ?? 0;
});
</script>

<template>
  <main class="h-full bg-secondary pt-5">
    <!-- CTA、標題、時間 -->
    <div
      class="relative z-10 mx-auto mb-11 flex flex-col items-center gap-2 text-center text-md text-neutral-900"
    >
      <h2 :class="{ invisible: !isLoaded }">
        {{
          isRelieved ? "讓火山降溫，從下班開始" : "火山悶燒中，你還不下班嗎？"
        }}
      </h2>
      <h1 class="text-h2 font-bold">啟動下班人生</h1>
      <NuxtLink to="/my/notify" class="flex items-center gap-1 font-bold">
        <img src="/icons/clock.svg" width="24" height="24" alt="" />{{
          reminderLabel
        }}
      </NuxtLink>
    </div>
    <!-- 爆發指數 -->
    <p
      class="relative z-10 flex items-center justify-center gap-1 text-sm font-bold text-neutral-900"
      :class="{ invisible: !isLoaded }"
    >
      <img src="/icons/light.svg" width="11" height="10" alt="" />
      爆發指數 {{ burstIndexOf(todaySummary) }}％
    </p>
    <!-- 火山君（會隨著爆發指數來換）。矮螢幕限制高度，火焰才不會蓋到爆發指數：
         圖片上方約 14% 是透明的，所以除以 0.858；桌面外框多一條 56px 的狀態列 -->
    <img
      v-if="isLoaded"
      :src="
        isRelieved
          ? '/images/home/green-volcano.webp'
          : '/images/home/red-volcano.webp'
      "
      :alt="isRelieved ? '綠色火山君' : '紅色火山君'"
      class="pointer-events-none absolute bottom-10 left-1/2 z-0 max-h-[calc((100%-240px)/0.858)] w-full max-w-91.5 -translate-x-1/2 object-contain object-bottom framed:max-h-[calc((100%-296px)/0.858)]"
    />
    <!-- 漸層底色&導覽選單 -->
    <div
      class="absolute bottom-0 left-1/2 z-10 w-full -translate-x-1/2 bg-linear-to-t from-[#49B3DD] from-40% to-[#49B3DD00] px-4 pt-2"
    >
      <!-- 下班儀式 -->
      <div
        class="mb-6 flex justify-center gap-6 text-center text-xs font-bold text-neutral-900"
      >
        <NuxtLink to="/mood" class="flex flex-col gap-2">
          <span
            class="rounded-full bg-neutral-900/50 p-5 shadow-button backdrop-blur-sm"
          >
            <img src="/icons/home/mood.svg" width="29" height="28" alt="" />
          </span>
          記錄心情
        </NuxtLink>
        <button
          type="button"
          class="flex flex-col gap-2"
          @click="showCeremonyNav = true"
        >
          <span
            class="rounded-full bg-neutral-900/50 p-5 shadow-button backdrop-blur-sm"
          >
            <img src="/icons/home/ceremony.svg" width="29" height="28" alt="" />
          </span>
          下班儀式
        </button>
        <NuxtLink to="/sleep" class="flex flex-col gap-2">
          <span
            class="rounded-full bg-neutral-900/50 p-5 shadow-button backdrop-blur-sm"
          >
            <img src="/icons/home/sleep.svg" width="29" height="28" alt="" />
          </span>
          {{ bedtime ? "我醒了" : "睡眠" }}
        </NuxtLink>
      </div>
      <!-- 切換頁面 -->
      <LayoutNavBar />
      <LayoutBottomBar class="mt-6.75 mb-2" />
    </div>
  </main>
  <CeremonySheet v-model="showCeremonyNav" />
  <!-- 舒服點了嗎？ -->
  <LayoutBottomSheet
    v-model="showFeelingBetter"
    label="舒服點了嗎？"
    hasBottomBar
  >
    <img
      src="/images/home/feeling-relieved.webp"
      width="240"
      height="240"
      alt=""
      class="mx-auto mb-6 block size-32"
    />
    <!-- 標題 -->
    <div class="mb-6 text-center">
      <h3 class="mb-2 text-xl font-bold text-white">舒服點了嗎？</h3>
      <p class="text-md text-neutral-300">今天的你，也值得好好喘口氣</p>
    </div>
    <!-- 時間&分貝數 -->
    <ul class="mb-6 space-y-4">
      <!-- 你釋放了 -->
      <li>
        <article class="flex items-center gap-4 rounded-3xl bg-neutral p-5">
          <img
            src="/icons/timer.svg"
            alt=""
            class="size-13 rounded-full bg-neutral-900 p-3"
          />
          <div>
            <h4 class="mb-0.5 text-sm text-neutral-300">你釋放了</h4>
            <ElapsedTime :seconds="yellingElapsedSec" />
          </div>
        </article>
      </li>
      <!-- 估算最高音量 -->
      <li>
        <article class="flex items-center gap-4 rounded-3xl bg-neutral p-5">
          <img
            src="/icons/voice.svg"
            alt=""
            class="size-13 rounded-full bg-neutral-900 p-3"
          />
          <div>
            <h4 class="mb-0.5 text-sm text-neutral-300">估算最高音量</h4>
            <p
              class="flex items-end gap-0.5 text-h5 font-bold text-alert-success"
            >
              {{ yellingPeakDb ?? "--"
              }}<span class="pb-0.5 text-xs font-normal">dB</span>
            </p>
          </div>
        </article>
      </li>
    </ul>
    <!-- 按鈕 -->
    <div
      class="flex items-center gap-4 text-center text-md font-bold text-neutral-950"
    >
      <NuxtLink to="/yelling" class="block flex-1 rounded-full bg-white py-3">
        繼續大吼
      </NuxtLink>
      <NuxtLink
        to="/analyze"
        class="block flex-1 rounded-full bg-alert-success py-3"
      >
        前往分析
      </NuxtLink>
    </div>
    <LayoutBottomBar class="mt-6.75 mb-2" />
  </LayoutBottomSheet>
  <!-- 平靜點了嗎？ -->
  <LayoutBottomSheet
    v-model="showFeelingCalm"
    label="平靜點了嗎？"
    hasBottomBar
  >
    <img
      src="/images/home/feeling-calm.webp"
      width="240"
      height="240"
      alt=""
      class="mx-auto mb-6 block size-32"
    />
    <!-- 標題 -->
    <div class="mb-6 text-center">
      <h3 class="mb-2 text-xl font-bold text-white">平靜點了嗎？</h3>
      <p class="text-md text-neutral-300">每天幾分鐘，慢慢變得更平靜</p>
    </div>
    <!-- 你呼吸了 -->
    <article class="mb-6 flex items-center gap-4 rounded-3xl bg-neutral p-5">
      <img
        src="/icons/timer.svg"
        alt=""
        class="size-13 rounded-full bg-neutral-900 p-3"
      />
      <div>
        <h4 class="mb-0.5 text-sm text-neutral-300">你呼吸了</h4>
        <ElapsedTime :seconds="breathingElapsedSec" />
      </div>
    </article>
    <!-- 按鈕 -->
    <div
      class="flex items-center gap-4 text-center text-md font-bold text-neutral-950"
    >
      <NuxtLink
        to="/find-peace"
        class="block flex-1 rounded-full bg-white py-3"
      >
        繼續呼吸
      </NuxtLink>
      <NuxtLink
        to="/analyze"
        class="block flex-1 rounded-full bg-alert-success py-3"
      >
        前往分析
      </NuxtLink>
    </div>
    <LayoutBottomBar class="mt-6.75 mb-2" />
  </LayoutBottomSheet>
</template>
