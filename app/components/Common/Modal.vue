<script setup lang="ts">
const show = defineModel<boolean>("show", { default: false });
defineProps<{
  /** 給螢幕報讀器唸的視窗名稱 */
  label: string;
}>();
const panel = useTemplateRef<HTMLElement>("panel");
const close = () => {
  show.value = false;
};
useOverlay(() => show.value, panel, close);
</script>

<template>
  <ClientOnly>
    <Teleport to="#app-overlay-root">
      <!-- Backdrop -->
      <Transition name="fade">
        <div
          v-if="show"
          class="pointer-events-auto absolute inset-0 z-40 bg-[#16161699]"
          @click="close"
        ></div>
      </Transition>

      <!-- Modal 本體 -->
      <Transition name="fade">
        <div
          v-if="show"
          ref="panel"
          role="dialog"
          aria-modal="true"
          :aria-label="label"
          tabindex="-1"
          class="pointer-events-auto absolute top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 outline-none"
        >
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
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
