<script setup>
useSeoMeta({
  title: "我的 | 健康生活 OFFWORK APP",
  ogTitle: "我的 | 健康生活 OFFWORK APP",
});
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
const nav = useTemplateRef("nav");
const isIntersecting = ref(true);

// 今天的練習摘要（來自存在瀏覽器的練習紀錄）；今天有練習才顯示「今天做了什麼？」
const todaySummary = useTodaySummary();
const today = useToday();
const { day, goal } = useDailyJournal(today);
const { records } = usePracticeRecords();
const meditation = computed(() =>
  practiceDay(records.value, "meditation", today.value),
);
const haveData = computed(
  () =>
    todaySummary.value.hasPractice ||
    day.value.moods.length ||
    day.value.minutes,
);

// 呼吸目標：「目標」頁設定的呼吸時長
const breathingTargetMinutes = ref(DEFAULT_BREATHING_MINUTES);

const sleepTargetHours = computed(() =>
  sleepTargetInHours({
    hours: Math.floor(goal.value / 60),
    minutes: goal.value % 60,
  }),
);
const sleepButton = computed(() => {
  const n = day.value.minutes;
  const reached = n && goal.value ? n >= goal.value : undefined;
  return {
    title: "睡眠",
    data: n ? Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0") : "—",
    unit: "時：分",
    color:
      reached === undefined
        ? "text-neutral-300"
        : reached
          ? "text-alert-success"
          : "text-accent",
    url: "/sleep",
    isUpStandard: reached,
  };
});
// 大吼：超過每日上限用紅色，和分析頁的「過多」一致
const yellingButton = computed(() => {
  const count = todaySummary.value.yellingCount;
  let color = "text-neutral-300";
  if (count)
    color = count > YELLING_DAILY_LIMIT ? "text-accent" : "text-alert-success";
  return {
    title: "大吼",
    data: String(count),
    unit: "次",
    color,
    url: "/analysis",
  };
});

// 呼吸：今天的分鐘數，有呼吸才標示是否達到目標（未達標用紅色，與睡眠卡片一致）
const breathingButton = computed(() => {
  const { minutes, reached: isReached } = breathingProgress(
    todaySummary.value.breathingSeconds,
    breathingTargetMinutes.value,
  );
  let color = "text-neutral-300";
  if (minutes) color = isReached ? "text-alert-success" : "text-accent";
  return {
    title: "呼吸",
    data: String(minutes),
    unit: "分",
    color,
    url: minutes ? "/find-peace#records" : "/find-peace",
    isUpStandard: minutes ? isReached : undefined,
  };
});
const showCeremonyNav = ref(false);
let observer = null;
// 因為需要觀察火山君自我介紹頁面是否離開視線
// IntersectionObserver(callback,[option])
const createObserver = () => {
  return new IntersectionObserver((entries) => {
    isIntersecting.value = entries[0].isIntersecting;
  });
};
onMounted(() => {
  observer = createObserver();
  observer.observe(nav.value);
  breathingTargetMinutes.value = readBreathingTargetMinutes();
});
onUnmounted(() => {
  observer.disconnect();
});
</script>
<template>
  <main class="bg-neutral-950">
    <div class="px-4 pt-4 text-white">
      <!-- 使用者區塊 -->
      <!-- 如果使用 fixed 會黏到整個頁面，套用手機框框時會飛走，所以要用 sticky -->
      <!-- 使用 sticky 會佔據實際大小所以用負值 margin 讓他不佔空間 -->
      <!-- 使用 opacity 讓出現有效果感覺，不像使用 hidden 和 block -->
      <!-- framed:top-14 是防止 sticky 時會黏到手機上邊時間電量那邊 -->

      <section
        :class="`${isIntersecting ? 'pointer-events-none opacity-0' : 'opacity-100'} sticky inset-x-0 top-0 z-50 -mb-12 flex min-h-12 items-center justify-between bg-neutral-950 transition-all duration-150 ease-linear framed:top-14`"
      >
        <div class="size-6 py-2 pr-2"></div>
        <h1 class="text-xl font-bold">我的</h1>
        <!-- 看不見時不能用鍵盤按到 -->
        <div class="py-2 pl-2" :inert="isIntersecting">
          <NuxtLink to="/my/settings">
            <img
              src="/icons/my/setting.svg"
              width="25"
              height="25"
              alt="設定"
            />
          </NuxtLink>
        </div>
      </section>
      <section :class="`mb-3 flex items-center bg-neutral-950 py-4`">
        <div ref="nav" :class="`flex items-center`">
          <div class="me-3">
            <div class="size-18 rounded-full border border-primary p-1">
              <div class="h-full w-full overflow-hidden rounded-full">
                <img
                  src="/images/home/normal-circle.webp"
                  width="240"
                  height="240"
                  alt=""
                />
              </div>
            </div>
          </div>
          <div class="">
            <h2 class="mb-2 text-lg font-bold">火山君</h2>
            <p class="text-xs leading-4 text-neutral-300">紀錄保存在這台裝置</p>
          </div>
        </div>

        <div class="ms-auto p-2">
          <NuxtLink to="/my/settings">
            <img
              src="/icons/my/setting.svg"
              width="25"
              height="25"
              alt="設定"
            />
          </NuxtLink>
        </div>
      </section>

      <NuxtLink
        to="/mood"
        class="mb-3 flex items-center gap-3 rounded-3xl bg-neutral-900 p-5"
        ><JournalFace
          v-if="day.moods.length"
          class="size-9"
          :score="day.moods[0].score"
        /><span class="font-bold">今天的心情</span
        ><span class="ml-auto text-sm text-primary"
          >{{
            day.moods.length
              ? feelings[day.moods[0].score - 1] +
                " ・ " +
                day.moods.length +
                " 筆"
              : "記錄心情"
          }}
          ›</span
        ></NuxtLink
      >
      <!-- 今天做了什麼 -->

      <section
        v-if="haveData"
        class="mb-3 rounded-3xl bg-neutral-900 px-6 pt-4 pb-7"
      >
        <div class="mb-1 flex items-center py-[9.5px]">
          <h2 class="text-lg font-bold">今天做了什麼？</h2>
          <div class="ms-auto">
            <NuxtLink to="/analyze" class="text-sm font-bold">
              查看更多
            </NuxtLink>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <CardButton :cardButton="yellingButton" />
          <CardButton
            :cardButton="{
              title: '冥想',
              data: String(meditation.sessions.length),
              unit: '次',
              color: meditation.seconds ? 'text-primary' : 'text-neutral-300',
              url: meditation.seconds ? '/meditation#records' : '/meditation',
            }"
          />
          <CardButton :cardButton="breathingButton" />
          <CardButton :cardButton="sleepButton" />
        </div>
      </section>
      <button
        v-else
        class="gradient-card-border relative mb-3 min-h-28 w-full overflow-hidden rounded-3xl bg-neutral px-6 py-[25.5px] text-start"
        :class="{ invisible: !ready }"
        :disabled="!ready"
        @click="showCeremonyNav = true"
      >
        <div class="max-w-51.75">
          <h2 class="mb-1 text-lg font-bold text-alert-success">
            開始下班儀式
          </h2>
          <p class="text-xs text-neutral-300">
            電腦要關機才不會當機，大腦也要下班才不會炸裂。
          </p>
        </div>
        <div class="absolute -top-5 right-[-39.49px] z-10 w-[182.49px]">
          <img
            src="/images/home/green-volcano.webp"
            width="1125"
            height="1710"
            alt=""
          />
        </div>
      </button>
      <!-- 深呼吸＋好好睡 = 情緒不崩潰 -->
      <section class="mb-3 rounded-3xl bg-neutral-900 px-6 py-7">
        <div class="mb-3">
          <h2 class="mb-2 text-lg font-bold">深呼吸＋好好睡 = 情緒不崩潰</h2>
          <p class="text-xs text-neutral-300">
            呼吸是遙控器，深吸一口氣，壞心情先按暫停。 睡眠是充電器，一夜好眠，心情滿電。
          </p>
        </div>
        <div class="flex flex-col gap-2">
          <CardButton
            :cardButton="{
              title: '呼吸',
              data: String(breathingTargetMinutes),
              unit: '分',
              color: 'text-alert-success',
              url: '/my/target/breath',
              icon: '/images/home/feeling-calm.webp',
              iconBg: 'bg-secondary',
            }"
          />
          <CardButton
            :cardButton="{
              title: '睡眠',
              data: String(sleepTargetHours),
              unit: '時',
              color: 'text-alert-success',
              url: '/my/target/sleep',
              icon: '/images/home/sleep-circle.webp',
              iconBg: 'bg-secondary-800',
            }"
          />
        </div>
      </section>
      <!-- notify -->
      <section class="mb-3 rounded-3xl bg-neutral-900 px-6 py-7">
        <NuxtLink to="/my/notify" class="mb-5 flex items-center">
          <div class="me-2">
            <img
              src="/icons/my/alarm-add-fill.svg"
              width="22"
              height="22"
              alt=""
            />
          </div>
          <p class="text-xs font-bold">通知</p>
          <div class="ms-auto">
            <img
              src="/icons/my/arrowRight.svg"
              width="17"
              height="17"
              alt=""
              class="size-6"
            />
          </div>
        </NuxtLink>
        <NuxtLink to="/my/data" class="mb-5 flex items-center text-xs font-bold"
          >資料備份 <span class="ml-auto text-lg">›</span></NuxtLink
        ><NuxtLink
          to="/support"
          class="mb-5 flex items-center text-xs font-bold"
          >使用說明與支援 <span class="ml-auto text-lg">›</span></NuxtLink
        ><NuxtLink to="/privacy" class="flex items-center">
          <div class="me-2">
            <img
              src="/icons/my/layout-grid-fill.svg"
              width="22"
              height="22"
              alt=""
            />
          </div>
          <p class="text-xs font-bold">隱私權政策</p>
          <div class="ms-auto">
            <img
              src="/icons/my/arrowRight.svg"
              width="17"
              height="17"
              alt=""
              class="size-6"
            />
          </div>
        </NuxtLink>
      </section>
      <!-- nav -->
      <div class="sticky inset-x-0 bottom-2">
        <LayoutNavBar />
        <LayoutBottomBar class="mt-6.75 mb-2" />
        <CeremonySheet v-model="showCeremonyNav" />
      </div>
    </div>
  </main>
</template>
