<script setup lang="ts">
const show = defineModel<boolean>({ required: true });
const { item = "紀錄" } = defineProps<{ item?: string }>();
defineEmits<{ confirm: [] }>();
</script>

<template>
  <CommonModal v-model:show="show" label="確認刪除">
    <div
      class="w-[min(85vw,320px)] rounded-3xl bg-neutral-900 p-6 text-center text-white"
    >
      <p class="text-lg font-bold">刪除這筆{{ item }}？</p>
      <p class="mt-1 mb-5 text-sm text-neutral-300">刪除後就找不回來了。</p>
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
          class="flex-1 rounded-full bg-accent py-3 font-bold text-neutral-1000"
          @click="
            $emit('confirm');
            show = false;
          "
        >
          確認刪除
        </button>
      </div>
    </div>
  </CommonModal>
</template>
