<script setup lang="ts">
const route = useRoute();

/* 換頁時捲回頂端；只換網址參數不算。桌面捲的是 .app-content，手機可能是整個視窗 */
const content = useTemplateRef("content");
function resetScroll() {
  content.value?.scrollTo({ top: 0, behavior: "instant" });
  window.scrollTo({ top: 0, behavior: "instant" });
}
watch(() => route.path, resetScroll, { flush: "post" });

/* 外框狀態列的時間，在每個整分更新；電腦睡眠後計時會停，回到頁面時重新對時 */
const currentTime = ref("");
let clockTimer: ReturnType<typeof setTimeout> | undefined;
function updateClock() {
  const now = new Date();
  currentTime.value = now.toTimeString().slice(0, 5);
  clearTimeout(clockTimer);
  clockTimer = setTimeout(updateClock, 60_000 - (now.getTime() % 60_000));
}

onMounted(() => {
  resetScroll();
  updateClock();
  document.addEventListener("visibilitychange", updateClock);
  window.addEventListener("focus", updateClock);
});
onUnmounted(() => {
  clearTimeout(clockTimer);
  document.removeEventListener("visibilitychange", updateClock);
  window.removeEventListener("focus", updateClock);
});

/* 各頁用 definePageMeta 設定的標題列和版面，欄位說明見 types/page-meta.d.ts */
const header = computed(() => route.meta.header);
const shell = computed(() => route.meta.shell ?? {});
const statusBarClass = computed(() => {
  if (shell.value.statusBar === "transparent") return "bg-transparent";
  if (shell.value.statusBar === "secondary") return "bg-secondary";
  return "bg-neutral-950/80 backdrop-blur-lg";
});
/** App 的狀態列與 Home 指示條後面那兩段底色，接續頁面的頂端與底端（native.css 使用） */
const insetColors = computed(() => ({
  "--inset-top-color": shell.value.statusBar
    ? "var(--color-secondary)"
    : "var(--color-neutral-950)",
  "--inset-bottom-color": shell.value.bottomColor ?? "var(--color-neutral-950)",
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
        <div
          ref="content"
          class="app-content | relative isolate size-full"
          :class="
            shell.scrollable === false
              ? 'overflow-hidden'
              : 'overflow-x-hidden overflow-y-auto'
          "
        >
          <!-- 狀態列 -->
          <header class="sticky top-0 z-40 text-white" :class="statusBarClass">
            <div
              class="hidden grid-cols-3 items-center py-2.5 text-center sm:grid"
              aria-hidden="true"
            >
              <span>{{ currentTime }}</span>
              <img src="/dynamic-island.svg" alt="" />
              <img src="/status.svg" width="126" height="14" alt="" />
            </div>
            <LayoutHeaderBar
              v-if="header"
              :title="header.title"
              :back-to="header.backTo"
              :use-previous="header.usePrevious"
            />
          </header>

          <slot />
        </div>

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
