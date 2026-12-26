<script setup lang="ts">
/** 拖過高度的多少比例就關 */
const CLOSE_RATIO = 0.3;
/** 拖到底時背板淡出的比例 */
const BACKDROP_FADE = 0.6;

const isOpen = defineModel<boolean>({ default: false });
const { hasBottomBar = false, handleClass = "pb-6" } = defineProps<{
  /** 給螢幕報讀器唸的視窗名稱 */
  label: string;
  hasBottomBar?: boolean;
  /** 把手和內容的間距；這一塊都能拖 */
  handleClass?: string;
}>();

const sheet = useTemplateRef("sheet");
const close = () => {
  isOpen.value = false;
};
useOverlay(() => isOpen.value, sheet, close);

/* 往下拖把手關閉。位移交給 CSS 變數，放開後彈回或滑出都由下面的 transition 處理 */
const isDragging = ref(false);
const dragY = ref(0);
let startY = 0;
let height = 1;
watch(isOpen, (open) => {
  if (open) dragY.value = 0;
});
function startDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  (event.currentTarget as Element).setPointerCapture(event.pointerId);
  startY = event.clientY;
  height = sheet.value!.offsetHeight;
  isDragging.value = true;
}
function drag(event: PointerEvent) {
  if (isDragging.value) dragY.value = Math.max(0, event.clientY - startY);
}
function endDrag() {
  if (!isDragging.value) return;
  isDragging.value = false;
  if (dragY.value > height * CLOSE_RATIO) close();
  else dragY.value = 0;
}
const backdropOpacity = computed(
  () => 1 - Math.min(1, dragY.value / height) * BACKDROP_FADE,
);
</script>

<template>
  <ClientOnly>
    <Teleport to="#app-overlay-root">
      <Transition name="backdrop" appear>
        <div
          v-if="isOpen"
          class="backdrop pointer-events-auto absolute inset-0 z-40 bg-[#16161699]"
          :style="{ '--backdrop-opacity': backdropOpacity }"
          @click="close"
        ></div>
      </Transition>
      <Transition name="sheet" appear>
        <div
          v-if="isOpen"
          ref="sheet"
          class="sheet pointer-events-auto absolute inset-x-0 bottom-0 z-50 max-h-[96%] overflow-y-auto overscroll-contain rounded-t-4xl bg-neutral-950 px-6 outline-none"
          :class="{ 'pb-10': !hasBottomBar, 'is-dragging': isDragging }"
          :style="{ '--drag-y': `${dragY}px` }"
          role="dialog"
          aria-modal="true"
          :aria-label="label"
          tabindex="-1"
        >
          <div
            class="-mx-6 cursor-grab touch-none pt-5 select-none active:cursor-grabbing"
            :class="handleClass"
            @pointerdown="startDrag"
            @pointermove="drag"
            @pointerup="endDrag"
            @pointercancel="endDrag"
          >
            <div class="mx-auto h-1.25 w-20 rounded-full bg-neutral-850"></div>
          </div>
          <button type="button" class="overlay-close" @click="close">
            關閉視窗
          </button>
          <slot />
        </div>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>

<style scoped>
.backdrop {
  opacity: var(--backdrop-opacity);
}
.backdrop-enter-active,
.backdrop-leave-active {
  transition: opacity 0.3s ease;
}
.backdrop-enter-from,
.backdrop-leave-to {
  opacity: 0;
}

.sheet {
  transform: translateY(var(--drag-y));
  transition: transform 0.2s ease-out;
  will-change: transform;
}
/* 放開後關閉時要滑出去，不能沿用拖曳中的設定 */
.sheet.is-dragging:not(.sheet-leave-active) {
  transition: none;
}
/* 關閉動畫還沒跑完，就能點後面的頁面 */
.backdrop-leave-active,
.sheet-leave-active {
  pointer-events: none;
}
.sheet-enter-active,
.sheet-leave-active {
  transition: transform 0.3s ease-in;
}
.sheet-enter-from,
.sheet-leave-to {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .sheet {
    transition: none;
  }
}
</style>
