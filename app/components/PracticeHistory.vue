<script setup lang="ts">
import type { PracticeRecord } from "~/utils/practiceRecords";

/** 呼吸和冥想頁下方的當日紀錄：選日期、看每一筆、逐筆刪除 */
const { type, name, items, today, isReady } = defineProps<{
  type: PracticeRecord["type"];
  /** 練習名稱，例如「冥想」 */
  name: string;
  /** 用來把紀錄裡的代號換成名稱 */
  items: { id: string; name: string }[];
  today: Date;
  isReady: boolean;
}>();
const selectedDate = defineModel<Date>({ required: true });

const { records, remove } = usePracticeRecords();
const history = computed(() =>
  practiceDay(records.value, type, selectedDate.value),
);
const isConfirming = ref(false);
const deleting = ref(0);

// 從分析頁點進來是要看紀錄，直接捲到這裡
const route = useRoute();
const section = useTemplateRef("section");
watch(
  () => isReady,
  async (ready) => {
    if (!ready || route.hash !== "#records") return;
    await nextTick();
    // 換頁時版面會先捲回頂端，等它做完
    setTimeout(() => section.value?.scrollIntoView({ block: "start" }));
  },
);
</script>
<template>
  <section
    ref="section"
    class="scroll-mt-28 space-y-4 rounded-[28px] bg-neutral-900 p-4 text-white"
    :class="{ invisible: !isReady }"
  >
    <h2 class="font-bold">{{ name }}紀錄</h2>
    <JournalDate v-model="selectedDate" :today="today" />
    <p class="text-center text-sm text-primary">
      {{
        history.sessions.length
          ? `${history.sessions.length} 次 ・ 共 ${elapsedText(history.seconds)}`
          : `這天還沒有${name}紀錄`
      }}
    </p>
    <div
      v-for="r in history.sessions"
      :key="r.startedAt"
      class="flex items-center gap-3 border-t border-neutral pt-3 text-sm"
    >
      <span class="text-neutral-300">{{
        clockText(new Date(r.startedAt))
      }}</span><strong>{{
        items.find((item) => item.id === r.techniqueId)?.name ?? name
      }}</strong
      ><span>{{ elapsedText(r.seconds) }}</span
      ><button
        type="button"
        class="ml-auto py-2 text-neutral-300"
        @click="
          deleting = r.startedAt;
          isConfirming = true;
        "
      >
        刪除
      </button>
    </div>
    <ConfirmRemoval v-model="isConfirming" @confirm="remove(type, deleting)" />
  </section>
</template>
