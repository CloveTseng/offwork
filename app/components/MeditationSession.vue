<script setup lang="ts">
const props = defineProps<{
  mode: (typeof meditations)[number];
  minutes: number;
  bell: boolean;
}>();
const emit = defineEmits(["close"]);
const {
  state,
  total,
  elapsed,
  cue,
  muted,
  pause,
  resume,
  finish,
  askEnd,
  chime,
} = useMeditation(props.mode, props.minutes, props.bell);
</script>
<template>
  <section
    class="flex min-h-[min(76dvh,640px)] flex-col items-center justify-evenly gap-5 py-4 text-center text-white"
  >
    <div class="flex w-full items-center justify-between">
      <span class="rounded-full bg-neutral-900 px-4 py-2 text-sm">{{
        mode.name
      }}</span>
      <button
        v-if="state !== 'done'"
        class="px-3 py-2 text-sm text-primary"
        :aria-pressed="!muted"
        @click="
          muted = !muted;
          if (!muted) chime();
        "
      >
        {{ muted ? "開啟提示音" : "關閉提示音" }}
      </button>
    </div>
    <div
      class="orb relative grid aspect-square w-[min(64vw,244px)] place-items-center rounded-full"
    >
      <svg
        viewBox="0 0 200 200"
        class="absolute inset-0 -rotate-90"
        fill="none"
        stroke-width="3"
      >
        <circle cx="100" cy="100" r="96" stroke="#ffffff20" />
        <circle
          cx="100"
          cy="100"
          r="96"
          pathLength="100"
          stroke="#c1e076"
          stroke-linecap="round"
          :stroke-dasharray="(elapsed / total) * 100 + ' 100'"
        />
      </svg>
      <img
        :src="mode.image"
        alt=""
        class="w-1/2 rounded-full"
        :class="{ float: state === 'playing' }"
      />
    </div>
    <div>
      <p class="text-sm text-secondary-200">
        {{
          state === "done"
            ? "這次練習了"
            : state === "playing"
              ? "剩餘時間"
              : "已暫停"
        }}
      </p>
      <p class="my-2 text-h1 font-bold tabular-nums">
        {{ elapsedText(state === "done" ? elapsed : total - elapsed) }}
      </p>
      <p
        aria-live="polite"
        class="mx-auto min-h-14 max-w-[280px] text-lg text-neutral-100"
      >
        {{
          state === "done"
            ? "已記下這次冥想。現在感覺如何？"
            : state === "ending"
              ? "要留下這次的練習紀錄嗎？"
              : state === "paused"
                ? "準備好了，再繼續。"
                : cue
        }}
      </p>
    </div>
    <div class="grid w-full gap-3">
      <template v-if="state === 'done'">
        <NuxtLink to="/mood" class="action bg-primary text-neutral-950"
          >記錄心情</NuxtLink
        >
        <button class="action bg-neutral-900" @click="emit('close')">
          完成
        </button>
      </template>
      <template v-else-if="state === 'ending'">
        <button
          v-if="elapsed"
          class="action bg-primary text-neutral-950"
          @click="finish(true)"
        >
          儲存 {{ elapsedText(elapsed) }} 並結束
        </button>
        <button
          class="action bg-neutral-900"
          @click="
            state = 'paused';
            resume();
          "
        >
          繼續冥想
        </button>
        <button
          class="py-2 text-neutral-300"
          @click="
            finish(false);
            emit('close');
          "
        >
          捨棄這次練習
        </button>
      </template>
      <template v-else>
        <button
          class="action bg-primary text-neutral-950"
          @click="state === 'playing' ? pause() : resume()"
        >
          {{ state === "playing" ? "暫停" : "繼續冥想" }}
        </button>
        <button class="action bg-neutral-900" @click="askEnd">提早結束</button>
      </template>
    </div>
  </section>
</template>
<style scoped>
.orb {
  background: radial-gradient(
    circle,
    #5ab3d255 0%,
    #5ab3d21c 51%,
    transparent 52%,
    transparent 60%,
    #5ab3d232 61%,
    transparent 62%
  );
}
.action {
  padding: 14px;
  border-radius: 99px;
  font-weight: 700;
}
@media (prefers-reduced-motion: no-preference) {
  .float {
    animation: drift 7s ease-in-out infinite alternate;
  }
}
@keyframes drift {
  to {
    transform: translateY(-7px) scale(1.07);
  }
}
</style>
