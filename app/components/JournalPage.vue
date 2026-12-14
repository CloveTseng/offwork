<script setup lang="ts">
import type { JournalEntry } from "~/utils/journal";
const props = defineProps<{ kind: JournalEntry["kind"] }>();
const sleep = props.kind === "sleep";
const label = sleep ? "睡眠" : "心情";
const { today, selectedDate, isToday } = usePracticeDate(useRoute().query.date);
const { list, remove } = useJournal();
const { day, goal } = useDailyJournal(selectedDate);
const items = computed(() => (sleep ? day.value.sleep : day.value.moods));
const latest = computed(() => items.value[0]);
const open = ref(false),
  editing = ref(false),
  confirm = ref(false);
const draft = ref<JournalEntry>();
const deleteId = ref("");
const { bedtime, setBedtime } = useBedtime();
const waking = ref<number | null>(null);
const bedtimeError = ref("");
function wake() {
  const now = new Date();
  const start = bedtime.value;
  if (!start) return;
  const age = now.getTime() - start.getTime();
  if (age < 0 || age >= 86400000) {
    bedtimeError.value = "請清除這次起點，再手動補登實際睡眠時間。";
    return;
  }
  if (clockText(start) === clockText(now)) {
    bedtimeError.value = "還不到一分鐘，請稍後再試。";
    return;
  }
  selectedDate.value = startOfDay(now);
  edit();
  waking.value = start.getTime();
  draft.value!.bed = clockText(start);
  bedtimeError.value = "";
}
function saved(date: Date) {
  if (waking.value && waking.value === bedtime.value?.getTime())
    setBedtime(null);
  selectedDate.value = date;
  open.value = false;
}
function edit(entry?: JournalEntry) {
  const now = new Date();
  const time = isToday.value ? clockText(now) : sleep ? "07:00" : "18:00";
  const bed = new Date(now.getTime() - 8 * 3600000);
  waking.value = null;
  editing.value = !!entry;
  draft.value = entry ?? {
    kind: props.kind,
    id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    date: toDateParam(selectedDate.value),
    time,
    bed: sleep ? (isToday.value ? clockText(bed) : "23:00") : undefined,
    score: 0,
    tags: [],
    note: "",
  };
  open.value = true;
}
const week = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const date = addDays(selectedDate.value, i - 6);
    const d = journalSummary(list.value, toDateParam(date));
    const value = sleep
      ? d.minutes
      : d.moods.reduce((sum, r) => sum + r.score, 0) / (d.moods.length || 1);
    return { date, value };
  }),
);
const mean = computed(() => {
  const days = week.value.filter((d) => d.value > 0);
  if (!days.length) return "尚無紀錄";
  const avg = days.reduce((sum, d) => sum + d.value, 0) / days.length;
  return sleep ? durationText(Math.round(avg)) : avg.toFixed(1) + " / 5";
});
const highest = computed(() =>
  sleep ? Math.max(480, goal.value, ...week.value.map((d) => d.value)) : 5,
);
</script>
<template>
  <main class="space-y-4 px-4 pb-3 text-white">
    <JournalDate v-model="selectedDate" :today="today" />
    <section
      class="gradient-card-border relative overflow-hidden rounded-[32px] p-5"
      :class="
        sleep
          ? 'bg-gradient-to-br from-secondary-800 to-secondary-950'
          : 'bg-gradient-to-br from-neutral to-neutral-900'
      "
    >
      <img
        :src="
          sleep
            ? '/images/home/sleep-circle.webp'
            : '/images/home/normal-circle.webp'
        "
        alt=""
        class="absolute right-4 top-5 size-[82px] rounded-full"
      />
      <div class="pr-20">
        <p class="text-sm text-white/80">
          {{
            sleep
              ? "睡眠總時長"
              : latest
                ? "最近一次心情"
                : isToday
                  ? "今天過得如何？"
                  : "那天過得如何？"
          }}
        </p>
        <h2 class="my-1 text-h5 font-bold">
          {{
            sleep
              ? latest
                ? durationText(day.minutes)
                : "還沒記錄"
              : latest
                ? feelings[latest.score - 1]
                : "記下這一刻"
          }}
        </h2>
        <NuxtLink
          v-if="sleep"
          to="/my/target/sleep"
          class="text-xs text-secondary-200"
          >目標 {{ durationText(goal) }}
          {{
            latest && goal
              ? day.minutes >= goal
                ? "・已達標"
                : "・未達標"
              : ""
          }}
          ›</NuxtLink
        >
        <p v-else class="text-sm text-neutral-300">
          {{
            latest
              ? latest.time + " ・ 共 " + items.length + " 筆"
              : "留一句話給自己"
          }}
        </p>
      </div>
      <button
        class="mt-5 w-full rounded-full bg-primary py-3 font-bold text-neutral-950"
        @click="edit()"
      >
        ＋ 新增{{ label }}紀錄
      </button>
      <div v-if="sleep && isToday" class="mt-3 text-center text-sm">
        <button
          v-if="!bedtime"
          class="w-full rounded-full bg-secondary-950/60 py-3 font-bold text-secondary-100"
          @click="
            setBedtime(new Date());
            bedtimeError = '';
          "
        >
          準備睡了
        </button>
        <template v-else>
          <p class="mb-2 text-secondary-100">
            {{ bedtime.getMonth() + 1 }}/{{ bedtime.getDate() }}
            {{ clockText(bedtime) }} 開始休息
          </p>
          <div class="flex gap-3">
            <button
              class="flex-1 py-3 text-neutral-200"
              @click="
                setBedtime(null);
                bedtimeError = '';
              "
            >
              清除起點
            </button>
            <button
              class="flex-1 rounded-full bg-secondary-100 py-3 font-bold text-secondary-950"
              @click="wake"
            >
              我醒了
            </button>
          </div>
          <p v-if="bedtimeError" role="alert" class="pt-2 text-orange-200">
            {{ bedtimeError }}
          </p>
        </template>
      </div>
    </section>
    <section class="gradient-card-border rounded-[28px] bg-neutral-900 p-5">
      <div class="flex items-center justify-between">
        <h2 class="font-bold">近七天</h2>
        <p class="text-sm text-primary">
          {{ mean === "尚無紀錄" ? mean : "平均 " + mean }}
        </p>
      </div>
      <div class="mt-4 grid grid-cols-7 gap-1">
        <button
          v-for="d in week"
          :key="d.date.getTime()"
          :aria-label="toDateParam(d.date)"
          class="flex flex-col items-center gap-2 text-xxs text-neutral-300"
          @click="selectedDate = d.date"
        >
          <span>{{
            d.value
              ? sleep
                ? (d.value / 60).toFixed(1)
                : d.value.toFixed(1)
              : "—"
          }}</span>
          <span
            class="flex h-14 w-3 items-end overflow-hidden rounded-full bg-neutral"
            ><span
              v-if="d.value"
              class="w-full rounded-full"
              :class="sleep ? 'bg-secondary-300' : 'bg-primary'"
              :style="{ height: Math.max(5, (d.value / highest) * 100) + '%' }"
            ></span
          ></span>
          <span
            :class="
              isSameDay(d.date, selectedDate) ? 'font-bold text-white' : ''
            "
            >{{ d.date.getMonth() + 1 }}/{{ d.date.getDate() }}</span
          >
        </button>
      </div>
      <p class="mt-3 text-xs text-neutral-300">
        {{
          sleep ? "按起床日加總時數，包含午睡。" : "心情由低到高為 1～5 分。"
        }}只計算有紀錄的日子。
      </p>
    </section>
    <h2 class="px-1 text-lg font-bold">
      {{ isToday ? "今天" : toDateParam(selectedDate) }}的{{ label }}
    </h2>
    <p
      v-if="!latest"
      class="rounded-3xl bg-neutral-900 p-5 text-sm text-neutral-300"
    >
      {{ sleep ? "睡到隔天的話，選起床那天就好。" : "這天還沒有心情紀錄。" }}
    </p>
    <article
      v-for="r in items"
      :key="r.id"
      class="gradient-card-border rounded-3xl bg-neutral-900 p-5"
    >
      <div class="flex items-center gap-3">
        <JournalFace :score="r.score" class="size-10 shrink-0" />
        <div>
          <h3 class="font-bold">
            {{
              sleep
                ? durationText(journalRange(r).minutes)
                : feelings[r.score - 1]
            }}
          </h3>
          <p class="text-sm text-neutral-300">
            {{
              sleep
                ? (journalRange(r).overnight ? "前晚 " : "") +
                  r.bed +
                  " – " +
                  r.time +
                  " ・ " +
                  qualities[r.score - 1]
                : r.time
            }}
          </p>
        </div>
      </div>
      <div
        v-if="r.tags.length"
        class="mt-3 flex flex-wrap gap-2 text-sm text-primary"
      >
        <span v-for="tag in r.tags" :key="tag">#{{ tag }}</span>
      </div>
      <p
        v-if="r.note"
        class="mt-3 whitespace-pre-wrap break-words text-sm text-neutral-100"
      >
        {{ r.note }}
      </p>
      <div class="mt-2 flex justify-end gap-4 text-sm">
        <button
          class="py-2 text-neutral-300"
          @click="
            deleteId = r.id;
            confirm = true;
          "
        >
          刪除</button
        ><button class="py-2 text-primary" @click="edit(r)">編輯</button>
      </div>
    </article>
    <div class="sticky bottom-0 bg-neutral-950 pb-2 pt-2">
      <LayoutNavBar /><LayoutBottomBar class="mt-5" />
    </div>
    <LayoutBottomSheet v-model="open" has-bottom-bar
      ><JournalEditor
        v-if="draft && open"
        :entry="draft"
        :editing="editing"
        @cancel="open = false"
        @saved="saved"
    /></LayoutBottomSheet>
    <ConfirmRemoval v-model="confirm" @confirm="remove(deleteId)" />
  </main>
</template>
