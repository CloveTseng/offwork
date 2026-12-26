<script setup>
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
useSeoMeta({
  title: "大吼 | 健康生活 OFFWORK APP",
  ogTitle: "大吼 | 健康生活 OFFWORK APP",
});

definePageMeta({
  shell: { scrollable: false },
});

// 按下麥克風才會出現的動畫，先在背景下載，開始時才不會慢一拍
const YELLING_IMAGE = "/images/yelling/yelling-red-volcano.webp";
useHead({
  link: [{ rel: "prefetch", as: "image", href: YELLING_IMAGE }],
});

const isYelling = ref(false);
useKeepAwake(() => isYelling.value);

// 麥克風音量：拿得到就顯示即時音量計並記錄最大分貝；
// 沒有麥克風或使用者沒開權限時，維持原本單純播放動畫的方式
const {
  status: micStatus,
  db: micDb,
  peakDb: micPeakDb,
  start: startMic,
  stop: stopMic,
} = useMicrophoneLevel();

// 新增：大吼開始時間與計時器
const yellingStartMs = ref(null);
let yellingTimer = null;

// 把「已經過秒數」寫入 sessionStorage
function writeYellingElapsed() {
  if (!import.meta.client || yellingStartMs.value === null) return;
  const elapsed = Math.max(
    0,
    Math.floor((Date.now() - yellingStartMs.value) / 1000),
  );
  sessionStore.save("yellingTimeElapsed", String(elapsed));
}

const startYelling = async () => {
  hasFinished = false;
  isYelling.value = true;
  yellingStartMs.value = null;
  sessionStore.save("yellingTimeElapsed", "0"); // 先清成 0
  sessionStore.save("yellingPeakDb", null);

  // 要求麥克風權限（瀏覽器規定要在點擊事件內呼叫）
  await startMic();
  // 等待授權時已經按停止或離開。停止後又重新開始的話，這裡會是新的一次在等待，也不能動
  if (
    hasFinished ||
    yellingStartMs.value !== null ||
    !["active", "unavailable"].includes(micStatus.value)
  )
    return;

  // 授權有結果才開始計時，看授權說明的時間不算在大吼裡
  yellingStartMs.value = Date.now();

  // 每秒更新一次
  if (yellingTimer) clearInterval(yellingTimer);
  yellingTimer = window.setInterval(writeYellingElapsed, 1000);
};

// 結束大吼：補記時長，並存一筆練習紀錄。
// 按停止與離開頁面都會呼叫，只處理第一次。
const { save: savePracticeRecord } = usePracticeRecords();
let hasFinished = false;

function finishYelling() {
  if (yellingTimer) {
    clearInterval(yellingTimer);
    yellingTimer = null;
  }
  if (hasFinished) return;
  hasFinished = true;
  // 還在等待授權，沒有真的開始
  if (yellingStartMs.value === null) {
    stopMic();
    return;
  }

  writeYellingElapsed();

  // 最大分貝：沒有收到麥克風音量時不記錄，首頁會顯示「--」
  const hasPeak = micStatus.value === "active" && micPeakDb.value !== null;
  const peakDb = hasPeak ? Math.round(micPeakDb.value) : undefined;
  if (hasPeak) sessionStore.save("yellingPeakDb", String(peakDb));
  stopMic();

  const seconds = Math.floor((Date.now() - yellingStartMs.value) / 1000);
  // 不滿 1 秒不算一次練習
  if (seconds >= 1) {
    savePracticeRecord({
      type: "yelling",
      startedAt: yellingStartMs.value,
      seconds,
      ...(hasPeak && { peakDb }),
    });
  }
}

function endIfHidden() {
  if (document.hidden && isYelling.value) {
    finishYelling();
    isYelling.value = false;
  }
}
onMounted(() => document.addEventListener("visibilitychange", endIfHidden));
onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", endIfHidden);
  finishYelling();
});
</script>

<template>
  <h1 class="relative z-10 py-2.5 text-center text-xl font-bold text-white">
    <NuxtLink
      v-if="!isYelling"
      :to="{ path: '/', query: { openCeremony: 'true' } }"
      class="absolute top-1/2 left-0 block -translate-y-1/2 py-2 pr-2 pl-4"
    >
      <img
        src="/icons/white-left-arrow.svg"
        width="24"
        height="24"
        alt="返回"
      />
    </NuxtLink>
    放聲大吼吧
  </h1>
  <!-- 大吼中 -->
  <main v-if="isYelling">
    <!-- 矮螢幕限制高度，火焰才不會蓋到標題。動態圖上方約 13% 是透明的，靜態圖幾乎沒有 -->
    <picture>
      <source
        media="(prefers-reduced-motion: reduce)"
        srcset="/images/yelling/before-yelling-red-volcano.webp"
      />
      <img
        :src="YELLING_IMAGE"
        width="320"
        height="512"
        alt="大吼中紅色火山君"
        class="pointer-events-none absolute bottom-26 left-1/2 z-0 max-h-[calc(100%-160px)] w-full max-w-93.75 -translate-x-1/2 object-contain object-bottom motion-safe:max-h-[calc((100%-160px)/0.87)] framed:max-h-[calc(100%-212px)] framed:motion-safe:max-h-[calc((100%-212px)/0.87)]"
      />
    </picture>
    <!-- 音量計、停止按鈕 -->
    <div
      class="absolute bottom-0 left-1/2 z-10 flex w-full -translate-x-1/2 flex-col items-center bg-linear-to-t from-neutral-950 from-40% to-neutral-950/0 pt-8"
    >
      <div class="mb-8 max-w-64.75">
        <!-- 拿不到麥克風（沒有裝置、沒開權限、瀏覽器不支援）時直條自己起伏；
             等待授權期間全暗，與開始前的畫面一致 -->
        <YellingVolumeMeter :db="micStatus === 'unavailable' ? null : micDb" />
      </div>
      <p class="mb-2 text-sm text-neutral-300">
        {{
          micStatus === "unavailable"
            ? "未使用麥克風，僅顯示動畫"
            : micStatus === "active"
              ? "音量為估算值"
              : "等待麥克風授權，還沒開始計時"
        }}
      </p>
      <!-- 停止按鈕 -->
      <div class="mb-10 rounded-full border-11 border-[#C0C7DC33]">
        <NuxtLink
          :to="
            yellingStartMs === null
              ? '/'
              : { path: '/', query: { openFeelingBetter: 'true' } }
          "
          class="block rounded-full bg-neutral-950 p-6"
          @click="finishYelling()"
        >
          <img
            src="/icons/yelling/stop-fill.svg"
            width="32"
            height="32"
            alt="停止大吼"
          />
        </NuxtLink>
      </div>
      <LayoutBottomBar class="mt-6.75 mb-2" />
    </div>
  </main>
  <!-- 準備大吼 -->
  <main v-else>
    <img
      src="/images/yelling/before-yelling-red-volcano.webp"
      width="1125"
      height="1710"
      alt="準備大吼紅色火山君"
      class="pointer-events-none absolute bottom-26 left-1/2 z-0 max-h-[calc(100%-160px)] w-full max-w-93.75 -translate-x-1/2 object-contain object-bottom framed:max-h-[calc(100%-212px)]"
    />
    <!-- 靜態音量圖片、開始按鈕 -->
    <div
      class="absolute bottom-0 left-1/2 z-10 flex w-full -translate-x-1/2 flex-col items-center bg-linear-to-t from-neutral-950 from-50% to-neutral-950/0 pt-8"
    >
      <img
        src="/images/yelling/volume.webp"
        width="259"
        height="67"
        alt=""
        class="mb-8"
      />
      <!-- 開始按鈕 -->
      <div class="mb-10 rounded-full border-11 border-[#C0C7DC33]">
        <button
          type="button"
          class="rounded-full bg-white p-6"
          :disabled="!ready"
          @click="startYelling"
        >
          <img
            src="/icons/yelling/mic.svg"
            width="32"
            height="32"
            alt="開始大吼"
          />
        </button>
      </div>
      <LayoutBottomBar class="mt-6.75 mb-2" />
    </div>
  </main>
</template>
