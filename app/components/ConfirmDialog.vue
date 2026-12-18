<script setup lang="ts">
const show = defineModel<boolean>({ required: true });
const { isDanger = false } = defineProps<{
  title: string;
  confirmLabel: string;
  /** 會刪除資料的動作，按鈕用紅色 */
  isDanger?: boolean;
}>();
const emit = defineEmits<{ confirm: [] }>();
// 關閉的淡出動畫期間按鈕還按得到，連按兩下只算一次
function confirm() {
  if (!show.value) return;
  show.value = false;
  emit("confirm");
}
</script>

<template>
  <CommonModal v-model:show="show" :label="title">
    <div
      class="w-[min(85vw,320px)] rounded-3xl bg-neutral-900 p-6 text-center text-white"
    >
      <p class="text-lg font-bold">{{ title }}</p>
      <div class="mt-1 mb-5 text-sm text-balance text-neutral-300">
        <slot />
      </div>
      <div class="flex gap-3">
        <button
          type="button"
          class="flex-1 rounded-full bg-neutral py-3"
          @click="show = false"
        >
          取消
        </button>
        <button
          type="button"
          class="flex-1 rounded-full py-3 font-bold text-neutral-1000"
          :class="isDanger ? 'bg-accent' : 'bg-primary'"
          @click="confirm"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </CommonModal>
</template>
