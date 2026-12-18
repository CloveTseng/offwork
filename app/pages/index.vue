<script setup>
useSeoMeta({
  title: "首頁 | 健康生活 OFFWORK APP",
  ogTitle: "首頁 | 健康生活 OFFWORK APP",
});

definePageMeta({
  shell: {
    scrollable: false,
    statusBar: "secondary",
    bottomColor: "#49B3DD",
  },
});

const route = useRoute();
const router = useRouter();
const { bedtime } = useBedtime();
const reminderLabel = ref("下班儀式");
onMounted(() => {
  const next = readReminders().find(
    (r) => r.type === "下班儀式" && r.isNotify && r.days.length,
  );
  if (next)
    reminderLabel.value =
      "下班儀式｜" +
      (next.isMorning ? "上午 " : "下午 ") +
      String(next.hour || 12).padStart(2, "0") +
      ":" +
      String(next.min).padStart(2, "0");
});

// 是否帶了 openCeremony 或 openFeelingBetter 或 openFeelingCalm 參數（空字串/true/1 都視為存在）
const hasOpenParam = computed(() => route.query.openCeremony !== undefined);
const hasFeelingParam = computed(
  () => route.query.openFeelingBetter !== undefined,
);
const hasCalmParam = computed(() => route.query.openFeelingCalm !== undefined);

// 控制 Buttom Sheets (下班儀式、舒服點了嗎？、平靜點了嗎？) 顯示狀態
const showCeremonyNav = ref(false);
const showFeelingBetter = ref(false);
const showFeelingCalm = ref(false);

// 今天是否已經做過練習（大吼或呼吸）：決定火山君的顏色、標語與爆發指數。
// 來自存在瀏覽器的練習紀錄，所以關掉分頁再回來仍然記得，隔天會重新開始
const todaySummary = useTodaySummary();
// 讀到紀錄前先不顯示火山君與標語，已經練習過的人才不會先看到「悶燒中」閃一下
const { isLoaded } = usePracticeRecords();
const isRelieved = computed(() => todaySummary.value.hasPractice);

// 監看 URL → UI（下班儀式）
watch(hasOpenParam, (has) => {
  if (has && !showCeremonyNav.value) showCeremonyNav.value = true;
  if (!has && showCeremonyNav.value) showCeremonyNav.value = false;
});

// 監看 URL → UI（舒服點了嗎？）
watch(hasFeelingParam, (has) => {
  if (has && !showFeelingBetter.value) showFeelingBetter.value = true;
  if (!has && showFeelingBetter.value) showFeelingBetter.value = false;
});

// 監看 URL → UI（平靜點了嗎？）
watch(hasCalmParam, (has) => {
  if (has && !showFeelingCalm.value) showFeelingCalm.value = true;
  if (!has && showFeelingCalm.value) showFeelingCalm.value = false;
});

// 監看 UI → 反映到 URL（關閉時移除參數；開啟時補上參數）
// 用 replace 避免塞滿歷史紀錄；若想用返回鍵關閉，這裡可改用 push
watch(showCeremonyNav, (open) => {
  if (!import.meta.client) return;
  const q = { ...route.query };
  if (open) {
    if (!("openCeremony" in q)) {
      router.replace({ query: { ...q, openCeremony: "true" } });
    }
  } else {
    if ("openCeremony" in q) {
      delete q.openCeremony;
      router.replace({ query: q });
    }
  }
});

// 大吼經過秒數（讀取 sessionStorage）
const yellingElapsedSec = ref(0);
const yellingMin = computed(() => Math.floor(yellingElapsedSec.value / 60));
const yellingSec = computed(() => yellingElapsedSec.value % 60);

// 這次大吼量到的最大分貝；沒有麥克風或沒開權限時沒有數值，顯示「--」
const yellingPeakDb = ref(null);

function readYellingElapsed() {
  if (!import.meta.client) return;
  const raw = sessionStore.read("yellingTimeElapsed");
  yellingElapsedSec.value = raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;

  const peak = parseInt(sessionStore.read("yellingPeakDb") ?? "", 10);
  yellingPeakDb.value = Number.isFinite(peak) ? peak : null;
}

// ──────────────────────────────────────────────
// 平穩呼吸：讀取 breathingTimeElapsed（秒）
// ──────────────────────────────────────────────
const breathingElapsedSec = ref(0);
const breathingMin = computed(() => Math.floor(breathingElapsedSec.value / 60));
const breathingSec = computed(() => breathingElapsedSec.value % 60);

function readBreathingElapsed() {
  if (!import.meta.client) return;
  const raw = sessionStore.read("breathingTimeElapsed");
  breathingElapsedSec.value = raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
}

// 首次進入頁面：若有參數就打開對應的 bottom sheet
onMounted(() => {
  if (hasOpenParam.value) showCeremonyNav.value = true;
  if (hasFeelingParam.value) showFeelingBetter.value = true;
  if (hasCalmParam.value) showFeelingCalm.value = true;

  // 一進頁面先讀一次（避免直接開 bottom sheet 時顯示不到）
  readYellingElapsed();
  readBreathingElapsed();
});

// UI → URL（舒服點了嗎？）；打開時再讀一次，確保顯示最新值
watch(showFeelingBetter, (open) => {
  if (!import.meta.client) return;
  const q = { ...route.query };
  if (open) {
    if (!("openFeelingBetter" in q)) {
      router.replace({ query: { ...q, openFeelingBetter: "true" } });
    }
    readYellingElapsed(); // <── 開啟當下更新
  } else {
    if ("openFeelingBetter" in q) {
      delete q.openFeelingBetter;
      router.replace({ query: q });
    }
  }
});

// UI → URL（平靜點了嗎？）；打開當下再讀一次，確保是最新
watch(showFeelingCalm, (open) => {
  if (!import.meta.client) return;
  const q = { ...route.query };
  if (open) {
    if (!("openFeelingCalm" in q)) {
      router.replace({ query: { ...q, openFeelingCalm: "true" } });
    }
    readBreathingElapsed();
  } else {
    if ("openFeelingCalm" in q) {
      delete q.openFeelingCalm;
      router.replace({ query: q });
    }
  }
});
</script>

<template>
  <main class="h-full bg-secondary pt-5">
    <!-- CTA、標題、時間 -->
    <div
      class="relative z-10 mx-auto mb-11 flex flex-col items-center gap-2 text-center text-md text-neutral"
    >
      <h2 :class="{ invisible: !isLoaded }">
        {{
          isRelieved ? "讓火山降溫，從下班開始" : "火山悶燒中，你還不下班嗎？"
        }}
      </h2>
      <h1 class="text-h2 font-bold text-neutral-900">啟動下班人生</h1>
      <span class="flex items-center gap-1 font-bold">
        <img src="/icons/clock.svg" width="24" height="24" alt="" />{{
          reminderLabel
        }}
      </span>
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
    :threshold="0.3"
    :backdrop-fade="0.6"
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
            <p class="flex gap-1 text-h5 font-bold text-alert-success">
              <span v-if="yellingMin" class="flex items-end gap-0.5">
                {{ yellingMin }}
                <span class="pb-0.5 text-xs font-normal">分</span>
              </span>
              <span class="flex items-end gap-0.5">
                {{ yellingSec }}
                <span class="pb-0.5 text-xs font-normal">秒</span>
              </span>
            </p>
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
    :threshold="0.3"
    :backdrop-fade="0.6"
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
        <p class="flex gap-1 text-h5 font-bold text-alert-success">
          <span v-if="breathingMin" class="flex items-end gap-0.5">
            {{ breathingMin }}
            <span class="pb-0.5 text-xs font-normal">分</span>
          </span>
          <span class="flex items-end gap-0.5">
            {{ breathingSec }}
            <span class="pb-0.5 text-xs font-normal">秒</span>
          </span>
        </p>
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
