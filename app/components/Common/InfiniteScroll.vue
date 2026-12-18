<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** 給螢幕報讀器唸的名稱，例如「時」「分」 */
    label: string;
    itemHeight: number;
    itemCounts: number;
    defaultValue?: number;
    scrollStyle?: string;
    itemStyle?: string;
    isNumberFormat?: boolean;
    isRotate?: boolean;
    /** 數值 0 要顯示成什麼（例如 12 小時制的 0 點顯示為 12）；不設定就照數字顯示 */
    zeroLabel?: string;
  }>(),
  {
    defaultValue: 0,
    scrollStyle: "",
    itemStyle: "",
    isNumberFormat: true,
    isRotate: false,
    zeroLabel: "",
  },
);
const emit = defineEmits<{ changeValue: [value: number] }>();

// 每一格顯示的文字
const formatValue = (value: number) => {
  if (value === 0 && props.zeroLabel) return props.zeroLabel;
  return value >= 10 ? value : `${props.isNumberFormat ? "0" : ""}${value}`;
};
const tempValue = ref(props.defaultValue);
const scrollbar = useTemplateRef<HTMLElement>("scroll");
const position = ref(0);

// 同一組數字重複三次，捲到頭尾時跳回中間那一組，做出無限捲動的效果
const COPIES = 3;

// 定位
function anchor() {
  const el = scrollbar.value!;
  const interval = props.itemHeight;
  // 可視範圍內會有幾個數
  const viewItemCount = el.clientHeight / interval;
  const isNearTop = props.defaultValue <= Math.round(viewItemCount / 2);
  el.scrollTop =
    ((isNearTop ? props.itemCounts : 0) + props.defaultValue - 2) * interval;
}
function handleScroll() {
  const el = scrollbar.value!;
  const interval = props.itemHeight;
  const top = el.scrollTop;
  const scrollHeight = interval * props.itemCounts * COPIES;
  const viewItemCount = Math.floor(el.clientHeight / interval);
  if (top <= 0) el.scrollTop = scrollHeight / COPIES + top;
  if (scrollHeight - top - el.clientHeight <= 0)
    el.scrollTop = top - props.itemCounts * (COPIES - 1) * interval;
  position.value = Math.floor(top / interval + viewItemCount / 2);
  tempValue.value = Math.floor(
    (top / interval + viewItemCount / 2) % props.itemCounts,
  );
  emit("changeValue", tempValue.value);
}
/** 方向鍵一次移動一格 */
function step(offset: 1 | -1) {
  scrollbar.value!.scrollTop += offset * props.itemHeight;
}
onMounted(anchor);
</script>
<template>
  <ul
    ref="scroll"
    role="spinbutton"
    tabindex="0"
    :aria-label="label"
    :aria-valuenow="tempValue"
    :aria-valuemin="0"
    :aria-valuemax="itemCounts - 1"
    :aria-valuetext="`${formatValue(tempValue)} ${label}`"
    class="scrollbar-hide flex snap-y flex-col overflow-scroll"
    :class="[scrollStyle, { 'rotate-box': isRotate }]"
    @scroll="handleScroll"
    @keydown.up.prevent="step(1)"
    @keydown.down.prevent="step(-1)"
  >
    <li
      v-for="(_, index) in itemCounts * COPIES"
      :key="index"
      aria-hidden="true"
      class="flex snap-center items-center justify-center text-h5 font-medium"
      :class="[
        itemStyle,
        {
          'text-primary': tempValue === index % itemCounts,
          rotate: isRotate && position === index,
        },
      ]"
    >
      {{ formatValue(index % itemCounts) }}
    </li>
  </ul>
</template>
<style>
.rotate-box li {
  transform: rotateX(-30deg);
}
.rotate ~ li {
  transform: rotateX(30deg);
}
.rotate-box .rotate {
  transform: rotateX(0);
}
</style>
