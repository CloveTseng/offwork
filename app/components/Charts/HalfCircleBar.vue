<script setup lang="ts">
const { value = 70 } = defineProps<{
  chartTitle: string;
  /** 指數（0–100） */
  value?: number;
}>();
const progress = ref(0);
const config = {
  cx: 50,
  cy: 52.5,
  r: 44.5,
  strokeWidth: 15,
};
const pathLength = Math.PI * config.r;
const pathD = `M ${config.cx - config.r} ${config.cy} A ${config.r} ${config.r} 0 0 1 ${config.cx + config.r} ${config.cy}`;
const strokeDashoffset = computed(
  () => pathLength * (1 - Math.max(0, Math.min(100, progress.value)) / 100),
);

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
// 抵達終點後回彈三次，每次越來越小
const bounceOut = (t: number) => {
  const x = t * 2.75;
  if (x < 1) return x ** 2;
  if (x < 2) return (x - 1.5) ** 2 + 0.75;
  if (x < 2.5) return (x - 2.25) ** 2 + 0.9375;
  return (x - 2.625) ** 2 + 0.984375;
};

let frameId = 0;
let isIntroPlaying = false;

/** 依序播放每一段：從目前數值滑到 to */
function play(steps: { to: number; ms: number; ease: typeof easeOut }[]) {
  cancelAnimationFrame(frameId);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    progress.value = value;
    isIntroPlaying = false;
    return;
  }
  let from = progress.value;
  let start = performance.now();
  const tick = (now: number) => {
    const { to, ms, ease } = steps[0]!;
    const t = Math.min(1, Math.max(0, (now - start) / ms));
    progress.value = from + (to - from) * ease(t);
    if (t === 1) {
      steps.shift();
      from = to;
      start = now;
    }
    if (steps.length) frameId = requestAnimationFrame(tick);
    else isIntroPlaying = false;
  };
  frameId = requestAnimationFrame(tick);
}

// 進場動畫：先衝到 100，再彈回實際數值
function playIntro() {
  progress.value = 0;
  isIntroPlaying = true;
  play([
    { to: 100, ms: 700, ease: easeInOut },
    { to: value, ms: 1000, ease: bounceOut },
  ]);
}

onMounted(playIntro);

// 數值改變（切換日期、資料載入完成）：進場動畫還在跑就以新數值重播，
// 否則直接滑到新數值
watch(
  () => value,
  (to) => {
    if (isIntroPlaying) playIntro();
    else play([{ to, ms: 600, ease: easeOut }]);
  },
);

onUnmounted(() => cancelAnimationFrame(frameId));
</script>

<template>
  <div class="relative z-0 my-5 flex flex-col items-center">
    <svg viewBox="0 0 100 60" class="z-0 h-35.5 w-62.5" aria-hidden="true">
      <path
        :d="pathD"
        fill="transparent"
        stroke="#44434A"
        :stroke-width="config.strokeWidth"
        stroke-linecap="round"
      />
      <path
        :d="pathD"
        fill="transparent"
        stroke="#F15A3C"
        :stroke-width="config.strokeWidth"
        :stroke-dasharray="pathLength"
        :stroke-dashoffset="strokeDashoffset"
        stroke-linecap="round"
        class="transition-all duration-700 motion-reduce:transition-none"
      />
    </svg>
    <div class="absolute -bottom-2 mt-2 flex flex-col items-center">
      <span class="my-1 font-bold">{{ chartTitle }}</span>
      <span class="text-[28px] font-bold">{{ progress.toFixed(0) }}%</span>
    </div>
  </div>
</template>
