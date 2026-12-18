<script setup lang="ts">
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
import { Capacitor } from "@capacitor/core";
import type { Reminder } from "~/utils/reminders";
import { CardNotify } from "#components";

const native = ref(false);
const status = useState("notificationStatus", () => "");
onMounted(() => {
  native.value = Capacitor.isNativePlatform();
});
let tempId: string | null = null;
const notifyList = ref<Reminder[]>([]);
onMounted(() => {
  notifyList.value = readReminders();
  watch(notifyList, saveReminders, { deep: true });
});

// 路由
const router = useRouter();
// 因為睡眠目標和呼吸目標，所以直接使用上一頁。
// 直接開啟這一頁（重新整理、貼網址）時站內沒有上一頁，改回「我的」，才不會跳出網站
const goBack = () => {
  if (window.history.state?.back) {
    router.back();
  } else {
    router.replace("/my");
  }
};

// 刪除通知
const deleteNotify = (id: string) => {
  notifyList.value = notifyList.value.filter((item) => {
    return item.id !== id;
  });
};
// 新增通知
const draft = ref<Reminder | null>(null);
const createNotify = () => {
  const id =
    crypto.randomUUID?.() ??
    crypto.getRandomValues(new Uint32Array(4)).join("-");
  draft.value = {
    id,
    type: "下班儀式",
    hour: 8,
    min: 0,
    isMorning: false,
    days: native.value ? ["mon", "tue", "wed", "thu", "fri"] : [],
    isNotify: false,
  };
  anchor(id);
};

// 通知開啟相關
const notifyModal = ref(false);
const switchNotify = async (state: boolean, id = tempId) => {
  if (native.value && state) {
    try {
      const { LocalNotifications } =
        await import("@capacitor/local-notifications");
      if (
        (await LocalNotifications.requestPermissions()).display !== "granted" ||
        !(await LocalNotifications.areEnabled()).value
      ) {
        status.value = "請先到系統設定允許 OFFWORK 傳送通知。";
        closeNotifyModal();
        return;
      }
    } catch {
      status.value = "無法取得通知權限，請稍後再試。";
      closeNotifyModal();
      return;
    }
  }
  const reminder = notifyList.value.find((item) => item.id === id);
  if (reminder) reminder.isNotify = state;
  closeNotifyModal();
};
const handleNotifyModal = (id: string) => {
  tempId = id;
  notifyModal.value = true;
};
const closeNotifyModal = () => {
  tempId = null;
  notifyModal.value = false;
};

// 時間bar相關
// 定位時間bar
const isOpen = ref(false);
watch(isOpen, (open) => {
  if (!open) draft.value = null;
});
const tempMin = ref(0);
const tempHour = ref(0);
const tempIsMorning = ref(false);
const isMorningScrollbar = useTemplateRef("isMorningRef");
const anchor = async (id: string) => {
  const item =
    draft.value?.id === id
      ? draft.value
      : notifyList.value.find((r) => r.id === id);
  if (!item) return;
  tempId = id;
  tempHour.value = item.hour;
  tempMin.value = item.min;
  tempIsMorning.value = item.isMorning;
  isOpen.value = true;
  await nextTick();
  scrollToHalf(item.isMorning);
};

const scrollToHalf = (isMorning: boolean) => {
  const el = isMorningScrollbar.value;
  if (el) el.scrollTop = isMorning ? 0 : el.scrollHeight - el.clientHeight;
};
const handleIsMorningScroll = () => {
  const el = isMorningScrollbar.value;
  if (el)
    tempIsMorning.value =
      el.scrollTop <= (el.scrollHeight - el.clientHeight) / 2;
};

const cancelHandler = () => {
  tempId = null;
  isOpen.value = false;
};
const submitHandler = () => {
  const item = draft.value ?? notifyList.value.find((r) => r.id === tempId);
  if (!item) return;
  Object.assign(item, {
    hour: tempHour.value,
    min: tempMin.value,
    isMorning: tempIsMorning.value,
  });
  if (draft.value) notifyList.value.unshift(item);
  draft.value = null;
  isOpen.value = false;
  if (!item.isNotify) handleNotifyModal(item.id);
  else tempId = null;
};

useSeoMeta({
  title: "通知 | 健康生活 OFFWORK APP",
  ogTitle: "通知 | 健康生活 OFFWORK APP",
});
</script>
<template>
  <main class="flex h-full flex-col">
    <!-- 功能列 -->
    <section class="flex items-center justify-between px-4 py-3">
      <button type="button" @click="goBack">
        <img
          src="/icons/my/arrow-left-s-line.svg"
          width="24"
          height="24"
          alt="返回"
        />
      </button>

      <h1 class="text-xl font-bold text-white">通知</h1>
      <div class="w-6"></div>
    </section>
    <p class="px-4 text-sm text-neutral-300">
      {{ native ? status : "目前只會儲存設定，時間到了不會發送通知。" }}
    </p>
    <section class="flex flex-col gap-4 px-4 pt-4">
      <CardNotify
        v-for="notify in notifyList"
        :key="notify.id"
        :notify="notify"
        @open-notify-modal="handleNotifyModal"
        @switch-notify="switchNotify"
        @open-time-modal="anchor"
        @delete-notify="deleteNotify"
      />
    </section>

    <div class="sticky inset-x-0 bottom-2 mt-auto">
      <div class="mx-auto mb-1.5 size-13 p-[2.36px]">
        <!-- 新增通知 -->
        <button
          class="flex h-full w-full items-center justify-center rounded-full bg-primary"
          :disabled="!ready"
          @click="createNotify"
        >
          <img
            src="/icons/my/add-large-fill.svg"
            width="30"
            height="30"
            alt="新增通知"
            class="size-[24.64px]"
          />
        </button>
      </div>
      <LayoutBottomBar class="mt-6.75" />
      <!-- 時間設定bar -->
      <LayoutBottomSheet
        v-model="isOpen"
        label="提醒時間"
        handleMarginBottom="mb-10"
        :threshold="0.3"
        :backdrop-fade="0.6"
      >
        <div
          class="relative mx-auto flex max-h-[213.5px] min-h-[213.5px] max-w-[198.5px] justify-between px-5 py-4.5"
        >
          <!-- 中間選中區塊 -->
          <div
            class="pointer-events-none absolute top-1/2 right-0 left-0 z-20 h-8.75 -translate-y-1/2 rounded-[7px] bg-[#78788014]"
          ></div>
          <!-- 時間區塊 -->
          <div class="gradient-background flex w-full text-md">
            <CommonInfiniteScroll
              :item-height="35"
              :item-counts="12"
              label="時"
              :default-value="tempHour"
              scrollStyle="text-[#B2B2B2] mr-10 font-normal"
              item-style="min-h-8.75 text-end"
              :is-number-format="false"
              zero-label="12"
              :is-rotate="true"
              @change-value="tempHour = $event"
            />
            <CommonInfiniteScroll
              :item-height="35"
              :item-counts="60"
              label="分"
              :default-value="tempMin"
              scrollStyle="text-[#B2B2B2] mr-8 font-normal"
              item-style="min-h-8.75"
              :is-rotate="true"
              @change-value="tempMin = $event"
            />
            <ul
              ref="isMorningRef"
              class="scrollbar-hide flex snap-y flex-col gap-1 overflow-scroll py-18 text-[#B2B2B2]"
              @scroll="handleIsMorningScroll"
            >
              <li
                v-for="isMorning in [true, false]"
                :key="String(isMorning)"
                class="self-center text-h5 font-normal"
                :class="{ 'text-primary': tempIsMorning === isMorning }"
              >
                <button
                  type="button"
                  :aria-label="isMorning ? '上午' : '下午'"
                  :aria-pressed="tempIsMorning === isMorning"
                  @click="scrollToHalf(isMorning)"
                >
                  {{ isMorning ? "AM" : "PM" }}
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div class="mt-5 flex w-full gap-2.5">
          <button
            class="w-full rounded-full bg-[#F1F1F1] px-6 py-3 font-bold"
            @click="cancelHandler"
          >
            取消
          </button>
          <button
            class="w-full rounded-full bg-primary px-6 py-3 font-bold"
            @click="submitHandler"
          >
            確定
          </button>
        </div>
      </LayoutBottomSheet>
    </div>
  </main>
  <!-- 通知開啟視窗：用共用的 Modal 掛在 App 畫面內，
       桌面預覽時遮罩才不會蓋到手機框外面；點遮罩會關閉視窗，不改變開關狀態 -->
  <CommonModal
    :show="notifyModal"
    label="要啟用這筆提醒嗎？"
    @update:show="(show) => !show && closeNotifyModal()"
  >
    <div class="min-w-85.75 rounded-2xl bg-neutral-950 px-4 py-5">
      <div class="mb-3">
        <h2 class="mb-2 text-center text-md font-medium text-white">
          要啟用這筆提醒嗎？
        </h2>
        <p class="text-center text-sm text-neutral-300">
          {{
            native
              ? "依選定的星期和時間，在這台裝置上提醒你。"
              : "目前只會儲存設定，時間到了不會發送通知。"
          }}
        </p>
      </div>
      <div class="mb-3 flex flex-col text-md font-bold text-neutral-950">
        <button
          @click="() => switchNotify(true)"
          class="mb-2 w-full rounded-full bg-primary px-6 py-3"
        >
          啟用
        </button>
        <button
          @click="() => switchNotify(false)"
          class="mb-2 w-full rounded-full bg-white px-6 py-3"
        >
          現在不要
        </button>
      </div>
    </div>
  </CommonModal>
</template>
<style scoped>
.gradient-background {
  mask: linear-gradient(
    180deg,
    #b2b2b24d 0%,
    #b2b2b2 25%,
    #b2b2b2 75%,
    #b2b2b24d 100%
  );
}
</style>
