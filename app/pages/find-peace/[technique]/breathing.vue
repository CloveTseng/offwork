<script setup>
definePageMeta({
  shell: {
    scrollable: false,
    statusBar: "transparent",
    bottomColor: "var(--color-secondary)",
  },
});

/* ──────────────────────────────────────────────
 * 基本：路由、呼吸法、SEO
 * ────────────────────────────────────────────── */
const route = useRoute();
const router = useRouter();
const goBack = useGoBack(() => `/find-peace/${technique.id}`);

// 依路由參數取得呼吸法；不存在就顯示 404（fatal 的說明見同資料夾 index.vue）
const technique = getBreathingTechnique(route.params.technique);
if (!technique) {
  throw createError({
    statusCode: 404,
    statusMessage: "Page Not Found",
    fatal: import.meta.client,
  });
}

useSeoMeta({
  title: `${technique.name}練習中 | 健康生活 OFFWORK APP`,
  ogTitle: `${technique.name}練習中 | 健康生活 OFFWORK APP`,
});

/* ──────────────────────────────────────────────
 * 呼吸分鐘數（query；無效時 fallback 預設分鐘數）
 * ────────────────────────────────────────────── */
// 這一頁是預先產生的，網址參數要等掛載後才拿得到，所以用 computed 而不是只讀一次
const breathingMinutes = computed(() => {
  const minutes = Number(route.query.minutes);
  return BREATHING_MINUTE_OPTIONS.includes(minutes)
    ? minutes
    : DEFAULT_BREATHING_MINUTES;
});

/* ──────────────────────────────────────────────
 * 呼吸練習：倒數、吸／憋／吐階段、暫停、時長紀錄
 *  - 倒數歸零後導向 /?openFeelingCalm
 * ────────────────────────────────────────────── */
const {
  remainingSec,
  phase,
  phaseIndex,
  phaseRemainingSec,
  transitionSec,
  isLungsFull,
  isRunning,
  isPaused,
  start: startSession,
  togglePause,
  stop: stopSession,
} = useBreathingSession(
  technique,
  () => breathingMinutes.value * 60,
  () => {
    router.replace("/?openFeelingCalm");
  },
);

// 格式化 MM:SS（分鐘至少 2 位）
const displayTime = computed(() => {
  const mm = String(Math.floor(remainingSec.value / 60)).padStart(2, "0");
  const ss = String(remainingSec.value % 60).padStart(2, "0");
  return `${mm}:${ss}`;
});

const phaseLabel = computed(() =>
  isPaused.value ? "已暫停" : BREATH_PHASE_LABELS[phase.value.type],
);

// 遮罩中心的偏移（相對於畫面中央 50%/50%）
const revealOffsetX = ref("0px"); // 例：'16px' 或 '2vw'
const revealOffsetY = ref("0px"); // 例：'24px' 或 '10vh'

/* ──────────────────────────────────────────────
 * 標題與操作按鈕：開始時先顯示幾秒再淡出，之後點畫面切換。
 * 暫停中，或用鍵盤移到按鈕上時一律顯示
 * ────────────────────────────────────────────── */
const CONTROLS_PEEK_MS = 4000;
const isControlsOpen = ref(false);
const hasKeyboardFocus = ref(false);
const showControls = computed(
  () =>
    expandMask.value &&
    (isControlsOpen.value || isPaused.value || hasKeyboardFocus.value),
);
let controlsTimer = null;

function peekControls() {
  isControlsOpen.value = true;
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => {
    isControlsOpen.value = false;
  }, CONTROLS_PEEK_MS);
}
function toggleControls() {
  clearTimeout(controlsTimer);
  isControlsOpen.value = !isControlsOpen.value;
}
function handlePauseClick() {
  togglePause();
  if (isRunning.value) peekControls();
}

/* ──────────────────────────────────────────────
 * 前置倒數（3 → 2 → 1 → 揭露 → 開始）
 * ────────────────────────────────────────────── */
const showReveal = ref(true); // 是否顯示遮罩＋文案
const preSec = ref(3); // 倒數數字
const expandMask = ref(false); // 最後 1 秒啟動擴張動畫
let preTimer = null;

function startPreRoll() {
  // 若已經在跑，避免重複啟動
  if (preTimer) return;

  // 明確重置前置狀態
  preSec.value = 3;
  expandMask.value = false;
  showReveal.value = true;

  preTimer = setInterval(() => {
    preSec.value -= 1;

    // 剩 1 秒：標題淡出+放大圓洞＋文案往下消失（動畫時間 1s）
    if (preSec.value === 1) {
      expandMask.value = true;
    }

    // 結束：關閉遮罩，主畫面動畫與呼吸倒數正式開始
    if (preSec.value <= 0) {
      clearInterval(preTimer);
      preTimer = null;

      preSec.value = 0; // 夾住，避免負數閃爍
      showReveal.value = false;

      startSession();
      peekControls();
    }
  }, 1000);
}

/* ──────────────────────────────────────────────
 * 生命週期：掛載/卸載
 * ────────────────────────────────────────────── */
onMounted(() => {
  startPreRoll();
});

onUnmounted(() => {
  clearTimeout(controlsTimer);
  if (preTimer) {
    clearInterval(preTimer);
    preTimer = null;
  }
});
</script>

<template>
  <!-- 倒數時顯示的呼吸法標題，會隨著 expandMask 淡出 -->
  <button
    type="button"
    class="absolute top-0 z-20 block w-full py-2.5 text-center text-xl font-bold text-white transition duration-1000 framed:top-14"
    :class="{ 'pointer-events-none opacity-0': expandMask }"
    :inert="expandMask"
    @click="goBack"
  >
    <span class="absolute top-1/2 left-0 block -translate-y-1/2 py-2 pr-2 pl-4">
      <img
        src="/icons/white-left-arrow.svg"
        width="24"
        height="24"
        alt="返回"
      />
    </span>
    {{ technique.name }}
  </button>
  <!-- 一開始的倒數、mask 動畫 -->
  <div
    v-if="showReveal"
    class="reveal-mask | pointer-events-none absolute inset-0 z-10 bg-neutral-950"
    :class="{ 'reveal-expand': expandMask }"
    :style="{ '--dx': revealOffsetX, '--dy': revealOffsetY }"
  ></div>
  <!-- 標題（永遠在洞口下方 20px） -->
  <h3
    v-if="showReveal"
    class="reveal-title pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 text-center text-h4 font-bold text-white transition-transform duration-1000 ease-breath"
    :class="{ 'reveal-slide': expandMask }"
    :style="{ '--dx': revealOffsetX, '--dy': revealOffsetY }"
  >
    準備開始囉
  </h3>
  <!-- 倒數數字（永遠在 h3 下方 20px） -->
  <p
    v-if="showReveal"
    class="reveal-count pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 text-center text-h1 font-bold text-alert-success transition-transform duration-1000 ease-breath"
    :class="{ 'reveal-slide': expandMask }"
    :style="{ '--dx': revealOffsetX, '--dy': revealOffsetY }"
  >
    {{ preSec }}
  </p>
  <!-- 呼吸中內容（--breath-duration：目前階段的動畫秒數，由子元素的 transition 讀取） -->
  <section
    class="content-origin h-full transform-gpu bg-secondary transition-transform duration-500 ease-breath framed:-mt-14 framed:pt-14"
    :class="[
      expandMask ? 'scale-100' : 'scale-[0.7]',
      { 'is-still': !isRunning },
    ]"
    :style="{
      '--dx': revealOffsetX,
      '--dy': revealOffsetY,
      '--breath-duration': `${transitionSec}s`,
    }"
    @click.self="toggleControls"
  >
    <h1
      class="pointer-events-none relative z-10 mb-6 py-2.5 text-center text-xl font-bold text-neutral-900 transition"
      :class="showControls ? 'opacity-100' : 'opacity-0'"
    >
      {{ technique.name }}
    </h1>
    <!-- 倒數分鐘數 -->
    <p
      class="pointer-events-none relative z-20 text-center text-h2 font-bold text-neutral-900"
    >
      {{ displayTime }}
    </p>
    <!-- 換階段時唸出「吸氣」「憋氣」「吐氣」；不含每秒變動的數字，才不會一直打斷 -->
    <p class="sr-only" aria-live="assertive">
      {{ isRunning || isPaused ? phaseLabel : "" }}
    </p>
    <main>
      <!-- 呼吸火山君。矮螢幕限制高度，雲圈才不會碰到倒數時間：圖片上方約 18% 是透明的；
           桌面外框多一條 56px 的狀態列 -->
      <img
        src="/images/find-peace/calm-breathe/breathing-green-volcano.webp"
        width="1125"
        height="1710"
        alt="呼吸綠色火山君"
        class="breathing-volcano | pointer-events-none absolute bottom-25.5 left-1/2 z-10 max-h-[calc((100%-227px)/0.82)] w-full max-w-97.75 -translate-x-1/2 object-contain object-bottom framed:max-h-[calc((100%-283px)/0.82)]"
        :class="{ 'is-full': isLungsFull }"
      />
      <!-- 背景呼吸圓圈 -->
      <div
        class="breathing-circle | pointer-events-none absolute bottom-72.5 left-1/2 z-0 rounded-full bg-secondary-300"
        :class="[
          expandMask ? 'size-57.75' : 'size-0',
          { 'is-full': isLungsFull },
        ]"
      ></div>
      <!-- 漸層色塊容器 -->
      <div
        class="breathing-floor | pointer-events-none absolute bottom-0 z-10 h-80 w-full bg-linear-to-t from-secondary from-50% to-secondary/0"
      >
        <!-- 吸氣吐氣容器 -->
        <div
          class="pointer-events-none absolute left-1/2 w-full max-w-50 -translate-x-1/2 text-center transition-all duration-300"
          :class="showControls ? 'top-11.5' : 'top-32.75'"
        >
          <!-- 吸氣吐氣 -->
          <div class="mb-6 h-6 rounded-full bg-white/20">
            <div
              class="breathing-bar | mx-auto h-6 rounded-full bg-white"
              :class="{ 'is-full': isLungsFull }"
            ></div>
          </div>
          <p class="text-h4 font-bold text-neutral-900" aria-hidden="true">
            <Transition name="breath-label" mode="out-in">
              <span :key="isPaused ? 'paused' : phaseIndex">
                {{ phaseLabel }}
                <!-- 該階段剩餘秒數（有憋氣或吸吐不等長的呼吸法才顯示）。
                     放在同一個過渡元素內，換階段時文字與秒數才會一起切換 -->
                <span
                  v-if="technique.showPhaseSeconds && !isPaused"
                  class="ml-1 inline-block min-w-[1ch] text-neutral-900/70 tabular-nums"
                >
                  {{ phaseRemainingSec }}
                </span>
              </span>
            </Transition>
          </p>
        </div>
        <!-- 暫停、停止容器 -->
        <div
          class="absolute top-40 flex w-full items-center justify-center gap-8 transition duration-300"
          :class="
            showControls
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          "
          :inert="!expandMask"
          @focusin="hasKeyboardFocus = $event.target.matches(':focus-visible')"
          @focusout="hasKeyboardFocus = false"
        >
          <!-- 暫停按鈕 -->
          <div class="rounded-full border-11 border-[#C0C7DC33]">
            <button
              type="button"
              class="rounded-full bg-white p-6"
              @click="handlePauseClick"
            >
              <img
                :src="
                  isPaused
                    ? '/icons/play-fill.svg'
                    : '/icons/find-peace/calm-breathe/pause.svg'
                "
                :alt="isPaused ? '繼續' : '暫停'"
                class="size-8"
              />
            </button>
          </div>
          <!-- 停止（直接結束並回到首頁） -->
          <!-- 用 replace：這一頁一打開就會倒數，留在瀏覽紀錄裡的話，按返回會自己開始新的練習 -->
          <NuxtLink replace to="/?openFeelingCalm" @click="stopSession()">
            <img
              src="/icons/find-peace/calm-breathe/stop.svg"
              width="53"
              height="53"
              alt="結束練習"
            />
          </NuxtLink>
        </div>
        <LayoutBottomBar
          class="absolute bottom-0 left-1/2 mt-6.75 mb-2 -translate-x-1/2"
        />
      </div>
    </main>
  </section>
</template>

<style scoped>
/* 讓自訂屬性可動畫（Chromium / Safari 皆支援；Firefox 不支援時會跳變但仍正確） */
@property --hole {
  syntax: "<length>";
  inherits: false;
  initial-value: 120px;
}

/* ===== 位置統一：以畫面中心為基準，允許偏移 =====
   --dx / --dy：洞口中心相對「畫面正中央(50%/50%)」的偏移量
   預設 0px；可在 template 的 :style 綁定自由調整。 */
.reveal-mask {
  --hole: 120px;
  --inset-shift: 0px; /* App 裡遮罩會延伸到安全區域，上下不等高時把洞口移回原位 */
  --dx: 0px;
  --dy: 0px;

  -webkit-mask-image: radial-gradient(
    circle at calc(50% + var(--dx)) calc(50% + var(--dy) + var(--inset-shift)),
    transparent var(--hole),
    #000 calc(var(--hole) + 1px)
  );
  mask-image: radial-gradient(
    circle at calc(50% + var(--dx)) calc(50% + var(--dy) + var(--inset-shift)),
    transparent var(--hole),
    #000 calc(var(--hole) + 1px)
  );
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  transition: --hole 1s cubic-bezier(0.6, 0, 0.4, 1);
}

/* 洞口擴張（你原本的數值可依需求微調） */
.reveal-expand {
  --hole: 650px;
}

/* ===== 內容縮放的原點：跟洞口中心一致 ===== */
.content-origin {
  --dx: 0px;
  --dy: 0px;
  transform-origin: calc(50% + var(--dx)) calc(50% + var(--dy));
}

/* ===== 兩段文字：永遠相對於洞口定位 ===== */
.reveal-title {
  left: calc(50% + var(--dx));
  top: calc(50% + var(--dy) + 160px);
}

.reveal-count {
  left: calc(50% + var(--dx));
  top: calc(50% + var(--dy) + 220px);
}

/* 文字的滑出動畫（保留你原來的 transform 視覺效果） */
.reveal-slide {
  /* 用 translate 而不是 transform：Tailwind 4 的 -translate-x-1/2 也是 translate 屬性，
     寫成 transform 兩者會疊加，文字會往左偏半個身位 */
  translate: -50% 550px; /* 僅作離場位移，不影響定位邏輯 */
}

/* ===== 呼吸動畫 =====
   三個元素都只有「吐完」與「吸飽（.is-full）」兩種狀態，
   吸氣 / 吐氣時在兩者之間過渡，過渡秒數由 --breath-duration 決定；
   憋氣、暫停、尚未開始時秒數為 0，畫面停在原地。 */

/* 火山君 */
.breathing-volcano {
  transition: bottom var(--breath-duration, 0s) cubic-bezier(0.6, 0, 0.4, 1);
}
.breathing-volcano.is-full {
  bottom: 85px;
}

/* 背景呼吸圓圈（寬高的過渡是進場時圓圈長出來的效果） */
.breathing-circle {
  transform: translateX(-50%) scale(1);
  transition:
    width 0.5s cubic-bezier(0.6, 0, 0.4, 1),
    height 0.5s cubic-bezier(0.6, 0, 0.4, 1),
    transform var(--breath-duration, 0s) cubic-bezier(0.6, 0, 0.4, 1);
}
.breathing-circle.is-full {
  transform: translateX(-50%) scale(5);
}

/* 吸氣吐氣白色條 */
.breathing-bar {
  width: 24px;
  transition: width var(--breath-duration, 0s) cubic-bezier(0.6, 0, 0.4, 1);
}
.breathing-bar.is-full {
  width: 100%;
}

/* 沒有在進行（倒數前、暫停、結束）時關掉呼吸動畫的過渡，畫面立刻回到起點並停住。
   只把秒數設成 0 不夠：吐氣途中暫停時目標狀態沒有變，進行到一半的過渡會繼續跑完 */
.is-still .breathing-volcano,
.is-still .breathing-bar {
  transition: none;
}
.is-still .breathing-circle {
  transition:
    width 0.5s cubic-bezier(0.6, 0, 0.4, 1),
    height 0.5s cubic-bezier(0.6, 0, 0.4, 1);
}

/* 吸/吐文字過渡 */
.breath-label-enter-active,
.breath-label-leave-active {
  transition: opacity 0.2s ease;
}
.breath-label-enter-from,
.breath-label-leave-to {
  opacity: 0.3;
}
.breath-label-enter-to,
.breath-label-leave-from {
  opacity: 1;
}
</style>
