<script setup lang="ts">
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
definePageMeta({ header: { title: "找回平靜", backTo: "/" } });
useSeoMeta({ title: "冥想 | OFFWORK" });
const active = ref(false);
const mode = ref(meditations[0]!);
const minutes = ref(3),
  bell = ref(true);
const { today, selectedDate } = usePracticeDate(useRoute().query.date);
const { records, removeMeditation } = usePracticeRecords();
const history = computed(() =>
  meditationDay(records.value, selectedDate.value),
);
const confirm = ref(false),
  deleting = ref(0);
onMounted(() => {
  const pref = deviceStore.readJson("meditationSettings");
  if (pref && typeof pref === "object") {
    if ("mode" in pref)
      mode.value = meditations.find((m) => m.id === pref.mode) ?? mode.value;
    if (
      "minutes" in pref &&
      typeof pref.minutes === "number" &&
      BREATHING_MINUTE_OPTIONS.includes(pref.minutes)
    )
      minutes.value = pref.minutes;
    if ("bell" in pref && typeof pref.bell === "boolean")
      bell.value = pref.bell;
  }
});
function start() {
  deviceStore.save(
    "meditationSettings",
    JSON.stringify({
      mode: mode.value.id,
      minutes: minutes.value,
      bell: bell.value,
    }),
  );
  selectedDate.value = today.value;
  active.value = true;
  view.value?.scrollIntoView({ block: "start" });
}
const view = useTemplateRef("view");
</script>
<template>
  <main ref="view" class="scroll-mt-28 px-4 pb-5 text-white">
    <MeditationSession
      v-if="active"
      :mode="mode"
      :minutes="minutes"
      :bell="bell"
      @close="active = false"
    />
    <template v-else>
      <PeaceTabs />
      <div class="grid gap-3">
        <button
          v-for="m in meditations"
          :key="m.id"
          :aria-pressed="mode.id === m.id"
          class="gradient-card-border flex items-center gap-4 rounded-[28px] bg-neutral-900 p-4 text-left"
          :class="mode.id === m.id ? 'ring-2 ring-primary' : ''"
          @click="mode = m"
        >
          <img
            :src="m.image"
            class="size-[68px] shrink-0 rounded-full object-contain"
            alt=""
          />
          <span
            ><strong
              class="mb-1 block"
              :class="mode.id === m.id ? 'text-primary' : ''"
              >{{ m.name }}</strong
            ><span class="text-sm text-neutral-300">{{ m.summary }}</span></span
          >
        </button>
      </div>
      <div class="my-5">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="font-bold">冥想時長（分鐘）</h2>
          <button
            role="switch"
            :aria-checked="bell"
            class="rounded-full bg-neutral-900 px-3 py-2 text-sm"
            @click="bell = !bell"
          >
            提示音 <span class="text-primary">{{ bell ? "開" : "關" }}</span>
          </button>
        </div>
        <div class="grid grid-cols-5 gap-2">
          <button
            v-for="n in BREATHING_MINUTE_OPTIONS"
            :key="n"
            :aria-pressed="minutes === n"
            class="rounded-full py-3 font-bold"
            :class="
              minutes === n ? 'bg-primary text-neutral-950' : 'bg-neutral-900'
            "
            @click="minutes = n"
          >
            {{ n }}
          </button>
        </div>
        <p class="mt-3 text-xs text-neutral-300">
          {{
            mode.id === "quiet"
              ? "不顯示文字引導。"
              : "練習中會依序顯示文字引導。"
          }}{{
            bell ? "開始和結束時會響一聲。" : ""
          }}切到背景會暫停，離開頁面會記下已練習的時間。
        </p>
        <button
          class="mt-4 w-full rounded-full bg-primary py-3 font-bold text-neutral-950"
          :disabled="!ready"
          @click="start"
        >
          開始冥想
        </button>
      </div>
      <section class="space-y-4 rounded-[28px] bg-neutral-900 p-4">
        <h2 class="font-bold">冥想紀錄</h2>
        <JournalDate v-model="selectedDate" :today="today" />
        <p class="text-center text-sm text-primary">
          {{
            history.sessions.length
              ? history.sessions.length +
                " 次 ・ 共 " +
                elapsedText(history.seconds)
              : "這天還沒有冥想紀錄"
          }}
        </p>
        <div
          class="flex items-center gap-3 border-t border-neutral pt-3 text-sm"
          v-for="r in history.sessions"
          :key="r.startedAt"
        >
          <span class="text-neutral-300">{{
            clockText(new Date(r.startedAt))
          }}</span><strong>{{
            meditations.find((m) => m.id === r.techniqueId)?.name ?? "冥想"
          }}</strong
          ><span>{{ elapsedText(r.seconds) }}</span
          ><button
            class="ml-auto py-2 text-neutral-300"
            @click="
              deleting = r.startedAt;
              confirm = true;
            "
          >
            刪除
          </button>
        </div>
      </section>
      <ConfirmRemoval v-model="confirm" @confirm="removeMeditation(deleting)" />
      <LayoutBottomBar class="mt-6" />
    </template>
  </main>
</template>
