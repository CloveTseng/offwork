<script setup lang="ts">
import type { Reminder } from "~/utils/reminders";

const TYPES: Reminder["type"][] = ["下班儀式", "睡眠"];
const DAYS = [
  { value: "sun", label: "日" },
  { value: "mon", label: "一" },
  { value: "tue", label: "二" },
  { value: "wed", label: "三" },
  { value: "thu", label: "四" },
  { value: "fri", label: "五" },
  { value: "sat", label: "六" },
];
const WEEKEND = ["sun", "sat"];

const { notify } = defineProps<{ notify: Reminder }>();
const emit = defineEmits<{
  openNotifyModal: [id: string];
  switchNotify: [state: boolean, id: string];
  openTimeModal: [id: string];
  deleteNotify: [id: string];
}>();
const isOpenDetail = ref(false);
const isOpen = ref(false);
const isConfirming = ref(false);

// 12 小時制沒有 0 點：時間選擇器的 0 代表 12 點
const timeText = computed(() =>
  [notify.hour || 12, notify.min]
    .map((n) => String(n).padStart(2, "0"))
    .join(":"),
);
const daysText = computed(() => {
  const days = DAYS.filter((day) => notify.days.includes(day.value));
  if (!days.length) return "未排定";
  if (days.length === 7) return "每天";
  if (days.length === 5 && days.every((day) => !WEEKEND.includes(day.value)))
    return "平日";
  return `週${days.map((day) => day.label).join("、")}`;
});

function toggleNotify() {
  if (notify.isNotify) emit("switchNotify", false, notify.id);
  else emit("openNotifyModal", notify.id);
}
function switchType(type: Reminder["type"]) {
  notify.type = type;
  isOpen.value = false;
}
</script>
<template>
  <div class="gradient-card-border rounded-4xl bg-neutral-900 pt-5 pb-6">
    <div class="px-6">
      <div class="flex min-h-11 items-center justify-between overflow-hidden">
        <button
          type="button"
          class="flex items-center gap-1 text-sm font-bold text-neutral-100 transition-transform duration-300"
          :class="{ '-translate-x-6': !isOpenDetail }"
          @click="isOpen = true"
        >
          <img
            src="/icons/my/bookmark-fill.svg"
            width="20"
            height="20"
            alt=""
          /><span class="sr-only">提醒類型：</span>{{ notify.type }}
        </button>
        <button
          type="button"
          class="z-10 py-2.5"
          :aria-expanded="isOpenDetail"
          @click="isOpenDetail = !isOpenDetail"
        >
          <img
            src="/icons/my/arrow-down-s-line.svg"
            width="24"
            height="24"
            alt="編輯提醒"
            class="size-6 transition-all duration-300"
            :class="{ 'rotate-180': isOpenDetail }"
          />
        </button>
      </div>
      <div class="flex items-end justify-between">
        <div class="z-10">
          <button
            type="button"
            class="z-20 mb-1 flex items-end gap-1 text-white"
            @click="emit('openTimeModal', notify.id)"
          >
            <span class="text-h5 font-medium">{{ timeText }}</span>
            <span class="mb-0.75 block h-fit text-xs font-normal">{{
              notify.isMorning ? "上午" : "下午"
            }}</span>
          </button>

          <p class="text-xs font-normal text-neutral-300">
            {{ daysText }}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          :aria-checked="notify.isNotify"
          :aria-label="`${notify.type}提醒，${timeText}`"
          class="relative z-10 h-8 w-14 rounded-full p-0.5 transition-all duration-300 ease-in-out"
          :class="notify.isNotify ? 'bg-alert-success' : 'bg-neutral-500'"
          @click="toggleNotify"
        >
          <span
            class="block size-7 rounded-full bg-white transition-all duration-300 ease-in-out"
            :class="
              notify.isNotify
                ? 'translate-x-6 shadow-[0px_3px_1px_0px_#0000000F,0px_3px_8px_0px_#00000026,0px_0px_0px_1px_#0000000A]'
                : ''
            "
          ></span>
        </button>
      </div>
    </div>

    <!-- 收合時用 inert 一起關掉鍵盤操作，看不見的刪除按鈕才不會被按到 -->
    <div
      class="mt-6 px-4 transition-all duration-300"
      :class="
        isOpenDetail
          ? 'z-50 translate-y-0 opacity-100'
          : '-mb-30 -translate-y-6 opacity-0'
      "
      :inert="!isOpenDetail"
    >
      <div
        role="group"
        aria-label="提醒星期"
        class="mb-2 flex items-center justify-between gap-[0.5px]"
      >
        <div
          v-for="day in DAYS"
          :key="day.value"
          class="relative p-1 text-xs font-normal"
        >
          <label
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
            :class="
              notify.days.includes(day.value)
                ? 'text-primary'
                : 'text-neutral-300'
            "
            :for="`${notify.id}-${day.value}`"
            >{{ day.label }}</label
          >
          <input
            :id="`${notify.id}-${day.value}`"
            v-model="notify.days"
            type="checkbox"
            :value="day.value"
            class="block size-9 cursor-pointer appearance-none rounded-full bg-neutral-850 checked:bg-neutral-950"
          />
        </div>
      </div>
      <button
        type="button"
        class="z-10 flex items-center gap-2 px-2 py-3 text-xs font-bold text-white"
        @click="isConfirming = true"
      >
        <img
          src="/icons/my/delete-bin-fill.svg"
          width="20"
          height="20"
          alt=""
        />
        刪除
      </button>
    </div>
  </div>
  <ConfirmRemoval
    v-model="isConfirming"
    item="提醒"
    @confirm="emit('deleteNotify', notify.id)"
  />
  <LayoutBottomSheet
    v-model="isOpen"
    label="提醒類型"
    handleMarginBottom="mb-5"
    :threshold="0.3"
    :backdrop-fade="0.6"
  >
    <ul>
      <li v-for="type in TYPES" :key="type">
        <button
          type="button"
          class="block w-full rounded-xl px-6 py-4 text-center text-md font-bold"
          :class="
            notify.type === type ? 'bg-neutral-900 text-primary' : 'text-white'
          "
          :aria-pressed="notify.type === type"
          @click="switchType(type)"
        >
          {{ type }}
        </button>
      </li>
    </ul>
  </LayoutBottomSheet>
</template>
