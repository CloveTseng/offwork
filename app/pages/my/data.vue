<script setup lang="ts">
import { Capacitor } from "@capacitor/core";
import type { Backup, ImportPlan } from "~/utils/backup";

definePageMeta({
  header: { title: "資料備份", backTo: "/my", usePrevious: true },
});
useSeoMeta({ title: "資料備份 | OFFWORK" });

const { journal, practice, exportAll, readFile, plan, importAll, clearAll } =
  useBackup();
const counts = computed(() => recordCountText(journal.value, practice.value));

const isReady = ref(false);
const isNative = ref(false);
// 舊版 Android 把 .json 當成一般檔案，只列 JSON 會選不到
const accept = ref(".json,application/json");
onMounted(() => {
  isReady.value = true;
  isNative.value = Capacitor.isNativePlatform();
  if (Capacitor.getPlatform() === "android")
    accept.value += ",application/octet-stream";
});

type Action = "export" | "import" | "clear";
const result = ref<{ action: Action; text: string; isError?: boolean }>();
const resultOf = (action: Action) =>
  result.value?.action === action ? result.value : undefined;
const isBusy = ref(false);
/** 訊息可以直接給使用者看的錯誤 */
class UserError extends Error {}
/** 一次只做一件事，做完把結果寫在該區塊的按鈕下面 */
async function run(
  action: Action,
  job: () => Promise<string | undefined>,
  failure: string,
) {
  if (isBusy.value) return;
  isBusy.value = true;
  result.value = undefined;
  try {
    const text = await job();
    if (text) result.value = { action, text };
  } catch (error) {
    result.value = {
      action,
      text: error instanceof UserError ? error.message : failure,
      isError: true,
    };
  } finally {
    isBusy.value = false;
  }
}

function startExport() {
  return run(
    "export",
    async () => {
      if (!(await exportAll())) return;
      return isNative.value
        ? "請到你選的 App 確認備份有存好。如果剛才沒有選，請再匯出一次。"
        : "備份已下載，請到瀏覽器的下載項目確認。";
    },
    "匯出失敗，請再試一次。",
  );
}

const nothingToAdd = (plan: ImportPlan) =>
  ["這份備份沒有可以加入的內容。", ...importNotes(plan)].join("");
const input = useTemplateRef("input");
const isImportOpen = ref(false);
const backup = shallowRef<Backup>();
const preview = shallowRef<ImportPlan>();
function chooseFile() {
  const file = input.value?.files?.[0];
  if (!file) return;
  return run(
    "import",
    async () => {
      const content = await readFile(file);
      // 清掉選擇，同一個檔案才能再選一次
      if (input.value) input.value.value = "";
      if (typeof content === "string") throw new UserError(content);
      const found = plan(content);
      if (!importText(found)) return nothingToAdd(found);
      backup.value = content;
      preview.value = found;
      isImportOpen.value = true;
    },
    "讀不到這個檔案，請再選一次。",
  );
}
function startImport() {
  return run(
    "import",
    async () => {
      const done = await importAll(backup.value!);
      if (!done)
        throw new UserError(
          "儲存空間不夠，或瀏覽器不允許儲存，這次沒有匯入任何資料。",
        );
      // 預覽之後，別的分頁可能已經匯入同一份
      if (!importText(done)) return nothingToAdd(done);
      return (
        `已加入${importText(done)}。` +
        (done.isBlocked
          ? isNative.value
            ? "通知權限沒有開啟，提醒不會響，請到系統設定允許。"
            : "這個瀏覽器還不能通知你，請到「我的 → 通知」完成設定。"
          : "")
      );
    },
    "匯入失敗，請再試一次。",
  );
}

const isClearOpen = ref(false);
function startClear() {
  return run(
    "clear",
    async () => {
      await clearAll();
      return "已清除這台裝置上的紀錄和設定。";
    },
    "清除失敗，請再試一次。",
  );
}
</script>

<template>
  <main class="space-y-3 px-4 pt-4 pb-12 text-neutral-200">
    <BackupSection title="匯出備份" :result="resultOf('export')">
      把心情、睡眠、練習紀錄和設定存成一個檔案，換裝置、清除瀏覽器資料或刪除 App
      前先留一份。檔案沒有加密，裡面有你寫的筆記，請存在自己信任的地方。
      <template #actions>
        <p class="mb-3 text-sm text-neutral-300">
          {{ isReady ? counts || "目前還沒有紀錄" : "\u00a0" }}
        </p>
        <button
          type="button"
          class="w-full rounded-full bg-primary py-3 font-bold text-neutral-1000"
          :disabled="!isReady"
          :aria-disabled="isBusy"
          @click="startExport"
        >
          匯出
        </button>
      </template>
    </BackupSection>
    <BackupSection title="匯入備份" :result="resultOf('import')">
      選擇之前匯出的檔案，把紀錄加回來。這台裝置已有的紀錄和設定不會改變。
      <template #actions>
        <input
          ref="input"
          type="file"
          class="hidden"
          aria-label="備份檔"
          :accept="accept"
          @change="chooseFile"
        />
        <button
          type="button"
          class="w-full rounded-full bg-primary py-3 font-bold text-neutral-1000"
          :disabled="!isReady"
          :aria-disabled="isBusy"
          @click="isBusy || input?.click()"
        >
          選擇檔案
        </button>
      </template>
    </BackupSection>
    <BackupSection title="清除資料" :result="resultOf('clear')">
      刪除{{
        isNative ? " App " : "這個瀏覽器"
      }}裡的所有紀錄、目標和提醒設定。已經匯出的備份檔不受影響。
      <template #actions>
        <button
          type="button"
          class="w-full rounded-full border border-accent py-3 font-bold text-white"
          :disabled="!isReady"
          :aria-disabled="isBusy"
          @click="isBusy || (isClearOpen = true)"
        >
          清除全部資料
        </button>
      </template>
    </BackupSection>
  </main>
  <ConfirmDialog
    v-model="isImportOpen"
    title="匯入這份備份？"
    confirm-label="匯入"
    @confirm="startImport"
  >
    <template v-if="preview">
      <p v-if="backup?.exportedAt">
        {{ backup.exportedAt.toLocaleDateString("zh-TW") }} 匯出
      </p>
      <p class="mt-2 text-white">會加入{{ importText(preview) }}。</p>
      <p v-for="note in importNotes(preview)" :key="note" class="mt-2">
        {{ note }}
      </p>
    </template>
  </ConfirmDialog>
  <ConfirmDialog
    v-model="isClearOpen"
    title="清除全部資料？"
    confirm-label="全部清除"
    is-danger
    @confirm="startClear"
  >
    {{
      counts ? `${counts}，還有目標和提醒設定` : "目標和提醒設定"
    }}都會刪除，刪除後就找不回來了。想留著的話，請先匯出備份。
  </ConfirmDialog>
</template>
