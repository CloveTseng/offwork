<script setup>
/* ──────────────────────────────────────────────
 * ① 路由 / 滾動復位
 *  - 桌面預覽真正捲動的是 .app-content
 *  - 小螢幕有可能是 window 在捲動
 * ────────────────────────────────────────────── */
const route = useRoute();
const appContentRef = ref(null);
const isClient = import.meta.client;

/** 將 .app-content 與 window 都捲回頂端（雙保險） */
function resetScroll() {
  if (!isClient) return;
  const el = appContentRef?.value;
  if (el) el.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: "auto" });
}

/** 路徑(path)改變才復位（query 變更不處理） */
watch(
  () => route.path,
  async () => {
    await nextTick(); // 等 overflow 類 class 切換完成
    resetScroll();
  },
);

/* ──────────────────────────────────────────────
 * ② 狀態列時間（每分鐘整點校時）
 * ────────────────────────────────────────────── */
const currentTime = ref("");
let minuteTimerId = null;

function renderNowHHMM() {
  const n = new Date();
  currentTime.value =
    `${String(n.getHours()).padStart(2, "0")}:` +
    `${String(n.getMinutes()).padStart(2, "0")}`;
}

/** 排到下一個整分觸發，長時間仍準 */
function scheduleNextMinuteTick() {
  const n = new Date();
  const ms = 60000 - (n.getSeconds() * 1000 + n.getMilliseconds());
  minuteTimerId = setTimeout(() => {
    renderNowHHMM();
    scheduleNextMinuteTick(); // 迭代下一個整分
  }, ms);
}

function clearMinuteTimer() {
  if (minuteTimerId) {
    clearTimeout(minuteTimerId);
    minuteTimerId = null;
  }
}

/** 立即校時 + 重排下一個整分 */
function resyncClock() {
  clearMinuteTimer();
  renderNowHHMM();
  scheduleNextMinuteTick();
}

/* ──────────────────────────────────────────────
 * ③ 全域事件（可見性 / 視窗焦點）
 *  - 回到分頁或重新聚焦時重新校時，避免落後
 * ────────────────────────────────────────────── */
function onVisibility() {
  if (!document.hidden) resyncClock();
}
function onFocus() {
  resyncClock();
}

function addGlobalListeners() {
  if (!isClient) return;
  document.addEventListener("visibilitychange", onVisibility, {
    passive: true,
  });
  window.addEventListener("focus", onFocus, { passive: true });
}
function removeGlobalListeners() {
  if (!isClient) return;
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("focus", onFocus);
}

/* ──────────────────────────────────────────────
 * ④ Header Meta（每頁透過 definePageMeta 注入）
 * ────────────────────────────────────────────── */
const headerMeta = computed(() => route.meta?.header || null);
const hasHeaderMeta = computed(() => !!headerMeta.value);

/* ──────────────────────────────────────────────
 * ⑤ 生命週期 / HMR 清理
 * ────────────────────────────────────────────── */
onMounted(() => {
  resetScroll(); // 初次載入也把內容區捲到頂
  if (!isClient) return;
  resyncClock(); // 啟動狀態列時間
  addGlobalListeners(); // 綁一次全域事件
});

onUnmounted(() => {
  clearMinuteTimer();
  removeGlobalListeners();
});

/** HMR（開發模式）熱替換時也清乾淨，避免累積 */
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    clearMinuteTimer();
    removeGlobalListeners();
  });
}

/* ──────────────────────────────────────────────
 * A) 版面設定（每頁透過 definePageMeta 的 shell 注入）
 *  - scrollable: false        → 內容區不可捲動
 *  - statusBar: "secondary"   → 狀態列使用 bg-secondary
 *  - statusBar: "transparent" → 狀態列透明
 *  - bottomColor              → App 裡 Home 指示條那一段的底色
 *  未宣告的頁面：可捲動、狀態列半透+模糊、底色深灰
 * ────────────────────────────────────────────── */
const shellMeta = computed(() => route.meta?.shell || {});

/* ──────────────────────────────────────────────
 * B) 視覺 class（由 shell 設定決定）
 * ────────────────────────────────────────────── */
const isNonScrollable = computed(() => shellMeta.value.scrollable === false);

const appContentScrollClass = computed(() =>
  isNonScrollable.value
    ? "overflow-hidden"
    : "overflow-x-hidden overflow-y-auto",
);

const statusBarBgClass = computed(() => {
  const statusBar = shellMeta.value.statusBar;
  if (statusBar === "transparent") return "bg-transparent";
  if (statusBar === "secondary") return "bg-secondary";
  return "bg-neutral-950/80 backdrop-blur-lg";
});

/** App 的狀態列與 Home 指示條後面那兩段底色，接續頁面的頂端與底端（native.css 使用） */
const insetColors = computed(() => ({
  "--inset-top-color": shellMeta.value.statusBar
    ? "var(--color-secondary)"
    : "var(--color-neutral-950)",
  "--inset-bottom-color":
    shellMeta.value.bottomColor ?? "var(--color-neutral-950)",
}));
</script>

<template>
  <!-- 外層容器：桌面置中，小螢幕滿版。視窗比手機外框矮時縮短外框，底部選單才不會跑到畫面外 -->
  <div
    class="app-wrapper-parent h-dvh items-center-safe justify-center sm:flex sm:py-8"
  >
    <div
      class="app-wrapper | relative h-full sm:h-[clamp(640px,calc(100dvh-4rem),812px)] sm:w-93.75"
      :style="insetColors"
    >
      <div
        class="app-viewport | relative size-full bg-neutral-950 sm:overflow-hidden sm:rounded-[50px]"
      >
        <section
          ref="appContentRef"
          class="app-content | relative isolate size-full"
          :class="appContentScrollClass"
        >
          <!-- 狀態列（背景 class 由白名單切換） -->
          <header
            class="sticky top-0 z-40 text-white"
            :class="statusBarBgClass"
          >
            <div
              class="hidden grid-cols-3 items-center py-2.5 text-center sm:grid"
              aria-hidden="true"
            >
              <span>{{ currentTime }}</span>
              <img src="/dynamic-island.svg" alt="" />
              <img src="/status.svg" width="126" height="14" alt="" />
            </div>
            <LayoutHeaderBar
              v-if="hasHeaderMeta"
              :title="headerMeta.title"
              :back-to="headerMeta.backTo"
            />
          </header>

          <!-- 子頁面插入點 -->
          <slot />
        </section>

        <!-- Teleport 目標：在視窗容器內，會被 overflow-hidden 裁切 -->
        <div
          id="app-overlay-root"
          class="pointer-events-none absolute inset-0"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 設定字型為思源黑體 */
.app-viewport {
  font-family: "Noto Sans TC", sans-serif;
}

@media (hover: none), (pointer: coarse) {
  .app-content {
    scrollbar-width: none;
  }
}
.app-content {
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: contain;
}

@media (min-width: 640px) {
  /* iPhone 外框 */
  .app-wrapper:before {
    content: "";
    width: calc(100% + 28px);
    height: calc(50% + 10px);
    position: absolute;
    bottom: calc(0% - 10px);
    left: 50%;
    z-index: 90;
    transform: translate(-50%);
    background-image: url(/iphone.svg);
    background-repeat: no-repeat;
    background-size: 100%;
    background-position: bottom center;
    pointer-events: none;
  }

  .app-wrapper:after {
    content: "";
    width: calc(100% + 28px);
    height: calc(50% + 10px);
    position: absolute;
    top: calc(0% - 10px);
    left: 50%;
    z-index: 90;
    transform: translate(-50%);
    background-image: url(/iphone.svg);
    background-repeat: no-repeat;
    background-size: 100%;
    background-position: top center;
    pointer-events: none;
  }
}
</style>
