<script setup lang="ts">
import type { JournalEntry } from "~/utils/journal";
// 直接編輯上層保管的草稿，面板關掉再打開時內容還在
const item = defineModel<JournalEntry>({ required: true });
const customTag = defineModel<string>("customTag", { required: true });
defineProps<{ editing: boolean }>();
const emit = defineEmits<{ cancel: []; saved: [date: Date] }>();
const sleep = item.value.kind === "sleep";
const words = sleep ? qualities : feelings;
const { save } = useJournal();
const error = ref("");
const options = computed(() => [...new Set([...moodTags, ...item.value.tags])]);
const range = computed(() =>
  item.value.bed && item.value.time && fromDateParam(item.value.date)
    ? journalRange(item.value)
    : null,
);
function toggle(tag: string) {
  error.value = "";
  const tags = item.value.tags;
  if (tags.includes(tag)) item.value.tags = tags.filter((t) => t !== tag);
  else if (tags.length < 5) tags.push(tag);
  else error.value = "最多選 5 個關鍵字。";
}
function addTag() {
  const tag = customTag.value.trim();
  if (tag && !item.value.tags.includes(tag)) toggle(tag);
  if (item.value.tags.includes(tag)) customTag.value = "";
}
function onTagEnter(event: KeyboardEvent) {
  // 用注音等輸入法選字時也會按 Enter，這時不能加入。
  // Safari 選字的 Enter 沒有 isComposing，只能用 keyCode 229 判斷
  if (event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  addTag();
}
function submit() {
  error.value = "";
  addTag();
  if (error.value) return;
  item.value.note = item.value.note.trim();
  error.value = save(item.value);
  if (!error.value) emit("saved", fromDateParam(item.value.date)!);
}
</script>
<template>
  <form
    class="space-y-4 text-white"
    @submit.prevent="submit"
    @input="error = ''"
  >
    <h2 class="text-center text-xl font-bold">
      {{ editing ? "編輯" : "新增" }}{{ sleep ? "睡眠" : "心情" }}紀錄
    </h2>
    <label class="block"
      >{{ sleep ? "起床日期" : "紀錄日期"
      }}<input
        type="date"
        v-model="item.date"
        :max="toDateParam(new Date())"
        required
    /></label>
    <div v-if="sleep">
      <div class="grid grid-cols-2 gap-3">
        <label>入睡時間<input v-model="item.bed" type="time" required /></label>
        <label
          >起床時間<input v-model="item.time" type="time" required
        /></label>
      </div>
      <p class="mt-2 text-sm text-secondary-300" v-if="range">
        {{ range.overnight ? "前一晚入睡" : "當天入睡" }} · 共
        {{ durationText(range.minutes) }}
      </p>
    </div>
    <label v-else class="block"
      >紀錄時間<input v-model="item.time" type="time" required
    /></label>
    <fieldset>
      <legend class="mb-3 font-bold">
        {{ sleep ? "睡得如何？" : "那時候心情如何？" }}
      </legend>
      <div class="grid grid-cols-5 gap-1">
        <button
          v-for="(word, i) in words"
          :key="word"
          type="button"
          class="rounded-2xl py-2 text-xs"
          :class="
            item.score === i + 1
              ? 'bg-neutral text-white ring-2 ring-primary'
              : 'text-neutral-300'
          "
          :aria-pressed="item.score === i + 1"
          @click="
            item.score = i + 1;
            error = '';
          "
        >
          <JournalFace :score="i + 1" class="mx-auto mb-2 size-9" />{{ word }}
        </button>
      </div>
    </fieldset>
    <fieldset v-if="!sleep">
      <legend class="mb-3 font-bold">
        心情關鍵字
        <span class="text-xs font-normal text-neutral-300"
          >{{ item.tags.length }} / 5</span
        >
      </legend>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          v-for="tag in options"
          :key="tag"
          class="rounded-full px-4 py-2 text-sm"
          :aria-pressed="item.tags.includes(tag)"
          :class="[
            item.tags.includes(tag)
              ? 'bg-primary text-neutral-950'
              : 'bg-neutral-900',
            { 'font-system': !moodTags.includes(tag) },
          ]"
          @click="toggle(tag)"
        >
          {{ tag }}
        </button>
      </div>
      <div class="flex items-end gap-2">
        <input
          v-model="customTag"
          aria-label="自訂關鍵字"
          placeholder="其他關鍵字"
          maxlength="10"
          @keydown.enter="onTagEnter"
        /><button
          type="button"
          class="shrink-0 rounded-full bg-neutral px-4 py-3 text-sm"
          @click="addTag"
        >
          加入
        </button>
      </div>
    </fieldset>
    <label class="block"
      >筆記
      <span class="text-xs text-neutral-300"
        >選填 · {{ item.note.length }} / 300</span
      >
      <textarea
        v-model="item.note"
        rows="3"
        maxlength="300"
        :placeholder="
          sleep ? '醒來的時候，還記得什麼夢？' : '今天發生了什麼事？'
        "
      />
    </label>
    <div
      class="sticky bottom-0 bg-neutral-950 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      <p v-if="error" class="mb-2 text-sm text-orange-300" role="alert">
        {{ error }}
      </p>
      <div class="flex gap-3">
        <button
          type="button"
          class="flex-1 rounded-full bg-neutral py-3 font-bold"
          @click="emit('cancel')"
        >
          取消
        </button>
        <button
          class="flex-1 rounded-full bg-primary py-3 font-bold text-neutral-950"
        >
          儲存紀錄
        </button>
      </div>
    </div>
  </form>
</template>
<style scoped>
input,
textarea {
  scroll-margin-bottom: 110px;
  color-scheme: dark;
  display: block;
  width: 100%;
  min-width: 0;
  margin-top: 8px;
  border-radius: 16px;
  background: #333339;
  padding: 12px;
  min-height: 48px;
  color: white;
  font-family: var(--font-system);
  font-size: 16px;
}
input:focus,
textarea:focus {
  outline: 2px solid #a4cd44;
}
</style>
