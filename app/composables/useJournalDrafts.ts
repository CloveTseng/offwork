import { parseDrafts, type JournalDrafts } from "~/utils/journalDrafts";
import type { JournalEntry } from "~/utils/journal";

const STORAGE_KEY = "journalDrafts";
const CLEARED_KEY = "clearedAt";

/** 清除全部資料後記下時間：瀏覽器收起來的分頁收不到通知，之後打開時靠它丟掉舊草稿 */
export function markDraftsCleared() {
  // App 的草稿存在同一個資料庫，會一起清掉
  if (!deviceStore.journal) deviceStore.save(CLEARED_KEY, String(Date.now()));
}

/** 寫到一半的紀錄，每一筆各留各的，離開頁面再回來還在 */
export function useJournalDrafts(kind: JournalEntry["kind"]) {
  return useState<JournalDrafts>("journalDrafts:" + kind, () => ({}));
}

/**
 * 手機切到別的 App 時，系統可能把分頁或 App 關掉，所以離開畫面時把草稿存起來，
 * 重新打開再放回去。只在 app.vue 用一次。
 */
export function usePersistentDrafts() {
  const mood = useJournalDrafts("mood");
  const sleep = useJournalDrafts("sleep");
  // 網頁只留在這個分頁，關掉就清除；App 沒有分頁，要存進資料庫
  const store = () => (deviceStore.journal ? deviceStore : sessionStore);
  let saved: string | null = null;

  function save() {
    const drafts = [mood.value, sleep.value].map(writtenDrafts);
    const isEmpty = drafts.every((list) => !Object.keys(list).length);
    const encoded = isEmpty ? null : JSON.stringify(drafts);
    if (encoded === saved) return;
    saved = encoded;
    store().save(STORAGE_KEY, encoded && `[${Date.now()},${encoded}]`);
  }
  function saveWhenHidden() {
    if (document.hidden) save();
  }
  // 另一個分頁清除了全部資料，這裡寫到一半的草稿也要清掉
  function syncClear(event: StorageEvent) {
    if (event.key !== null) return;
    mood.value = {};
    sleep.value = {};
    save();
  }
  onMounted(() => {
    const stored = store().readJson(STORAGE_KEY);
    if (Array.isArray(stored)) {
      const [savedAt, drafts] = stored;
      if (savedAt > Number(deviceStore.read(CLEARED_KEY))) {
        saved = JSON.stringify(drafts);
        mood.value = { ...parseDrafts(drafts?.[0], "mood"), ...mood.value };
        sleep.value = { ...parseDrafts(drafts?.[1], "sleep"), ...sleep.value };
      } else store().save(STORAGE_KEY, null);
    }
    document.addEventListener("visibilitychange", saveWhenHidden);
    window.addEventListener("pagehide", save);
    window.addEventListener("storage", syncClear);
  });
  onUnmounted(() => {
    document.removeEventListener("visibilitychange", saveWhenHidden);
    window.removeEventListener("pagehide", save);
    window.removeEventListener("storage", syncClear);
  });
}
