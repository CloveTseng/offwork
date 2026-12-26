<script setup lang="ts">
import type { JournalDraft } from "~/utils/journalDrafts";
import type { JournalEntry } from "~/utils/journal";
const props = defineProps<{ kind: JournalEntry["kind"] }>();
const sleep = props.kind === "sleep";
const label = sleep ? "睡眠" : "心情";
const { today, selectedDate, isToday, isReady } = usePracticeDate();
const { list, remove } = useJournal();
const { day, goal } = useDailyJournal(selectedDate);
const items = computed(() => (sleep ? day.value.sleep : day.value.moods));
const latest = computed(() => items.value[0]);
const open = ref(false),
  confirm = ref(false);
// 寫到一半不小心關掉面板或離開頁面時留著草稿，再打開同一筆就能接著寫。
// 按「取消」或儲存才清掉；沒有改過的草稿會重新產生（見 openDraft），才會用當下的時間
const drafts = useJournalDrafts(props.kind);
const draftKey = ref("");
const draft = computed(() => drafts.value[draftKey.value]);
// 編輯到一半，另一個分頁清除了全部資料
watch(draft, (current) => {
  if (!current) open.value = false;
});
const deleteId = ref("");
const { bedtime, setBedtime } = useBedtime();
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
  bedtimeError.value = "";
  openDraft("wake:" + start.getTime(), {
    item: { ...blankEntry(), bed: clockText(start) },
    bedtime: start.getTime(),
  });
}
function clearBedtime() {
  // 「我醒了」寫到一半的內容改放到新增紀錄，起點清除後才打得開
  const key = "wake:" + bedtime.value?.getTime();
  const kept = drafts.value[key];
  if (kept && isWritten(kept)) {
    const newKey = "new:" + kept.item.date;
    const other = drafts.value[newKey];
    if (!other || !isWritten(other))
      drafts.value[newKey] = { ...kept, bedtime: null };
  }
  delete drafts.value[key];
  setBedtime(null);
  bedtimeError.value = "";
}
function saved(date: Date) {
  if (draft.value?.bedtime && draft.value.bedtime === bedtime.value?.getTime())
    setBedtime(null);
  selectedDate.value = date;
  discard();
}
function discard() {
  delete drafts.value[draftKey.value];
  open.value = false;
}
function openDraft(
  key: string,
  {
    item,
    editing = false,
    bedtime = null,
  }: Partial<JournalDraft> & Pick<JournalDraft, "item">,
) {
  const kept = drafts.value[key];
  if (!kept || !isWritten(kept))
    drafts.value[key] = {
      item: { ...item, tags: [...item.tags] },
      customTag: "",
      original: JSON.stringify(item),
      editing,
      bedtime,
    };
  draftKey.value = key;
  open.value = true;
}
function add() {
  openDraft("new:" + toDateParam(selectedDate.value), { item: blankEntry() });
}
function edit(entry: JournalEntry) {
  openDraft("edit:" + entry.id, { item: entry, editing: true });
}
function removeEntry() {
  remove(deleteId.value);
  delete drafts.value["edit:" + deleteId.value];
}
function blankEntry(): JournalEntry {
  const now = new Date();
  const bed = new Date(now.getTime() - 8 * 3600000);
  return {
    kind: props.kind,
    id: randomId(),
    date: toDateParam(selectedDate.value),
    time: isToday.value ? clockText(now) : sleep ? "07:00" : "18:00",
    bed: sleep ? (isToday.value ? clockText(bed) : "23:00") : undefined,
    score: 0,
    tags: [],
    note: "",
  };
}
const week = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const date = addDays(selectedDate.value, i - 6);
    const d = journalSummary(list.value, toDateParam(date));
    const value = sleep
      ? d.minutes
      : d.moods.reduce((sum, r) => sum + r.score, 0) / (d.moods.length || 1);
    const text = value ? (sleep ? value / 60 : value).toFixed(1) : "—";
    const label = value ? text + (sleep ? " 小時" : " 分") : "沒有紀錄";
    return { date, value, text, label };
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
  <!-- 內容不滿一頁時撐滿剩餘高度，底部選單才會和其他分頁在同一個位置
       （扣掉 HeaderBar 48px；桌面外框再扣狀態列 56px） -->
  <main
    class="flex min-h-[calc(100%-48px)] flex-col gap-4 px-4 text-white framed:min-h-[calc(100%-104px)]"
  >
    <div class="contents" :class="{ invisible: !isReady }">
      <JournalDate v-model="selectedDate" :today="today" />
      <section
        class="gradient-card-border relative overflow-hidden rounded-4xl p-5"
        :class="
          sleep
            ? 'bg-linear-to-br from-secondary-800 to-secondary-950'
            : 'bg-linear-to-br from-neutral to-neutral-900'
        "
      >
        <img
          :src="
            sleep
              ? '/images/home/sleep-circle.webp'
              : '/images/home/normal-circle.webp'
          "
          alt=""
          class="absolute top-5 right-4 size-20.5 rounded-full"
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
          @click="add"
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
                @click="clearBedtime"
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
            :aria-label="`${d.date.getMonth() + 1}/${d.date.getDate()}，${d.label}`"
            :aria-current="isSameDay(d.date, selectedDate) ? 'date' : undefined"
            class="flex flex-col items-center gap-2 text-xxs text-neutral-300"
            @click="selectedDate = d.date"
          >
            <span>{{ d.text }}</span>
            <span
              class="flex h-14 w-3 items-end overflow-hidden rounded-full bg-neutral"
              ><span
                v-if="d.value"
                class="w-full rounded-full"
                :class="sleep ? 'bg-secondary-300' : 'bg-primary'"
                :style="{
                  height: Math.max(5, (d.value / highest) * 100) + '%',
                }"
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
          class="mt-3 flex flex-wrap gap-2 font-system text-sm text-primary"
        >
          <span v-for="tag in r.tags" :key="tag">#{{ tag }}</span>
        </div>
        <p
          v-if="r.note"
          class="mt-3 font-system text-sm wrap-break-word whitespace-pre-wrap text-neutral-100"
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
    </div>
    <div class="sticky bottom-0 mt-auto bg-neutral-950 pt-2 pb-2">
      <LayoutNavBar /><LayoutBottomBar class="mt-6.75" />
    </div>
  </main>
  <!-- 放在 main 外面：掛載前的佔位元素會多吃一格 gap，底部選單會先高後低跳一下 -->
  <LayoutBottomSheet
    v-model="open"
    :label="(draft?.editing ? '編輯' : '新增') + label + '紀錄'"
    has-bottom-bar
    ><JournalEditor
      v-if="draft"
      v-model="draft.item"
      v-model:custom-tag="draft.customTag"
      :editing="draft.editing"
      @cancel="discard"
      @saved="saved"
  /></LayoutBottomSheet>
  <ConfirmRemoval v-model="confirm" @confirm="removeEntry" />
</template>
