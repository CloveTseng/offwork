<script setup lang="ts">
import { Capacitor } from "@capacitor/core";
import { downloadFile } from "~/lib/backupFile";
import { nativePermission } from "~/lib/nativePermission";
import { canNotify } from "~/lib/webReminders";
import type { Reminder } from "~/utils/reminders";

usePageTitle("通知");

const ready = ref(false);
const native = ref(false);
const status = useState("notificationStatus", () => "");
// 詢問視窗關掉後，App 會重新排程並改寫 status，所以被拒絕的說明要分開記
const isDenied = ref(false);
// 使用者去系統設定允許後回來，就不用再提醒
async function recheckDenied() {
  if (!document.hidden && isDenied.value)
    isDenied.value = !(await nativePermission(false));
}
onMounted(() => {
  native.value = Capacitor.isNativePlatform();
  ready.value = true;
});

// 網頁版：網頁開著時自己跳通知，關掉後要靠行事曆
const permission = ref<NotificationPermission | "unsupported">("default");
const readPermission = () => {
  permission.value = canNotify() ? Notification.permission : "unsupported";
};
const askPermission = () =>
  void Notification.requestPermission().then(readPermission);
onMounted(() => {
  readPermission();
  // 使用者可能剛去網站設定改過權限
  window.addEventListener("focus", readPermission);
  document.addEventListener("visibilitychange", recheckDenied);
});
onUnmounted(() => {
  window.removeEventListener("focus", readPermission);
  document.removeEventListener("visibilitychange", recheckDenied);
});
const enabled = computed(() => notifyList.value.filter((r) => r.isNotify));
const webStatus = computed(() => {
  if (!enabled.value.length)
    return permission.value === "unsupported"
      ? "這個瀏覽器不能跳通知。開啟提醒後，請加入行事曆。"
      : "開啟提醒後，網頁開著時會通知你，也可以加入行事曆。";
  if (enabled.value.some((r) => !r.days.length))
    return "部分提醒還沒選星期，選好後才會響。";
  return {
    granted: "網頁開著時會準時通知你。關掉網頁也想收到，請加入行事曆。",
    default: "還沒允許瀏覽器通知，允許後網頁開著時才會通知你。",
    denied: "瀏覽器封鎖了通知。請到網站設定允許，或加入行事曆來收提醒。",
    unsupported: "這個瀏覽器不能跳通知，請加入行事曆來收提醒。",
  }[permission.value];
});
const canExport = computed(() => enabled.value.some((r) => r.days.length));
const siteUrl = useRuntimeConfig().public.siteUrl;
const isExported = ref(false);
// 第一次匯出時產生並留著：同一台裝置重新匯出，行事曆才認得是同一批提醒
const calendarId = ref<string | null>(null);
onMounted(() => {
  calendarId.value = deviceStore.read("calendarId");
});
function exportCalendar() {
  const id = calendarId.value ?? randomId();
  const text = remindersCalendar(notifyList.value, new Date(), siteUrl, id);
  if (!text) return;
  downloadFile("offwork-reminders.ics", text, "text/calendar;charset=utf-8");
  deviceStore.save("calendarId", id);
  calendarId.value = id;
  isExported.value = true;
}

let tempId: string | null = null;
const notifyList = ref<Reminder[]>([]);
onMounted(() => {
  notifyList.value = readReminders();
  watch(
    notifyList,
    (list) => {
      // 從別的分頁同步過來的內容不必再存一次
      if (JSON.stringify(list) !== JSON.stringify(readReminders()))
        saveReminders(list);
    },
    { deep: true },
  );
  window.addEventListener("storage", syncReminders);
});
onUnmounted(() => window.removeEventListener("storage", syncReminders));
// 別的分頁改了提醒時跟著更新，否則在這裡一改就會蓋掉那邊的
function syncReminders(event: StorageEvent) {
  if (event.key === "reminders" || event.key === null)
    notifyList.value = readReminders();
}

// 睡眠目標、呼吸目標、設定和首頁都能進來，所以回到剛才那一頁
const goBack = useGoBack(() => "/my");

// 刪除通知
const deleteNotify = (id: string) => {
  notifyList.value = notifyList.value.filter((item) => item.id !== id);
};
// 新增通知
const draft = ref<Reminder | null>(null);
const createNotify = () => {
  const id = randomId();
  draft.value = {
    id,
    type: "下班儀式",
    hour: 8,
    min: 0,
    isMorning: false,
    days: [...WORKDAYS],
    isNotify: false,
  };
  anchor(id);
};

// 通知開啟相關
const notifyModal = ref(false);
const switchNotify = async (state: boolean, id = tempId) => {
  // 瀏覽器規定要在點擊當下詢問。不等結果：不允許通知的人還是能用行事曆
  if (!native.value && state && canNotify()) askPermission();
  isDenied.value = false;
  if (native.value && state) {
    try {
      if (!(await nativePermission(true))) {
        isDenied.value = true;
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

// 選時間的面板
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
      {{
        !native
          ? webStatus
          : isDenied
            ? "請先到系統設定允許 OFFWORK 傳送通知。"
            : status
      }}
    </p>
    <div v-if="!native && (canExport || calendarId)" class="px-4 pt-3">
      <button
        v-if="enabled.length && permission === 'default'"
        type="button"
        class="mb-2 w-full rounded-full bg-primary py-3 font-bold text-neutral-1000"
        @click="askPermission"
      >
        允許通知
      </button>
      <button
        v-if="canExport"
        type="button"
        class="w-full rounded-full border border-primary py-3 font-bold text-primary"
        @click="exportCalendar"
      >
        加入行事曆
      </button>
      <p v-if="canExport" class="mt-2 text-xs text-neutral-300" role="status">
        {{
          isExported
            ? "檔案已下載，打開它就能加進行事曆。"
            : "下載行事曆檔，讓手機或電腦的行事曆每週提醒你。"
        }}
      </p>
      <p v-if="calendarId" class="mt-1 text-xs text-neutral-300">
        行事曆不會跟著這裡更新：改了提醒要再加入一次，關掉或刪除的提醒也要到行事曆裡刪除。
      </p>
    </div>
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
      <LayoutBottomSheet v-model="isOpen" label="提醒時間" handle-class="pb-10">
        <div
          class="relative mx-auto flex max-h-[213.5px] min-h-[213.5px] max-w-[198.5px] justify-between px-5 py-4.5"
        >
          <!-- 中間選中區塊 -->
          <div
            class="pointer-events-none absolute top-1/2 right-0 left-0 z-20 h-8.75 -translate-y-1/2 rounded-[7px] bg-[#78788014]"
          ></div>
          <!-- 時間區塊 -->
          <div class="flex w-full text-md wheel-fade">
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
              : permission === "unsupported"
                ? "這個瀏覽器不能跳通知，啟用後請加入行事曆，由行事曆提醒你。"
                : "網頁開著時會通知你。關掉網頁也想收到，可以再加入行事曆。"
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
