<script setup lang="ts">
const { result } = defineProps<{
  title: string;
  /** 做完之後要告訴使用者的結果 */
  result?: { text: string; isError?: boolean };
}>();
// 小螢幕上結果會落在畫面下緣外面，捲到看得見的位置
const message = useTemplateRef("message");
watch(
  () => result,
  () => message.value?.scrollIntoView({ block: "center" }),
  { flush: "post" },
);
</script>

<template>
  <section class="gradient-card-border rounded-3xl bg-neutral-900 p-5">
    <h2 class="mb-2 text-lg font-bold text-white">{{ title }}</h2>
    <p class="mb-4"><slot /></p>
    <slot name="actions" />
    <!-- 容器一直都在，螢幕報讀器才會唸出後來放進去的文字 -->
    <div aria-live="polite">
      <p
        v-if="result"
        ref="message"
        class="mt-3 text-sm"
        :class="result.isError ? 'text-orange-300' : 'text-primary'"
      >
        {{ result.text }}
      </p>
    </div>
  </section>
</template>
