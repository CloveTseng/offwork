import type { PracticeRecord } from "~/utils/practiceRecords";

/**
 * 練習紀錄的共用狀態：整個 App 共用同一份，新增後各頁面會即時更新。
 *
 * 伺服器端沒有 localStorage，所以初始一律是空的，等元件掛載後才讀取；
 * 這樣伺服器渲染與瀏覽器第一次渲染的畫面才會一致。
 */
export function usePracticeRecords() {
  const records = useState<PracticeRecord[]>("practiceRecords", () => []);
  const isLoaded = useState("practiceRecordsLoaded", () => false);

  function load() {
    if (!import.meta.client) return;
    records.value = readPracticeRecords();
    isLoaded.value = true;
  }

  // 每次寫入前都重讀：另一個分頁可能已經存了新的紀錄，用舊陣列寫回去會把它蓋掉
  function update(change: (records: PracticeRecord[]) => PracticeRecord[]) {
    load();
    records.value = change(records.value);
    writePracticeRecords(records.value);
  }

  /** 存一筆紀錄；同一次練習（種類與開始時間相同）再存一次會更新原本那筆 */
  function save(record: PracticeRecord) {
    update((list) => upsertPracticeRecord(list, record));
  }

  function remove(type: PracticeRecord["type"], startedAt: number) {
    update((list) =>
      list.filter((r) => r.type !== type || r.startedAt !== startedAt),
    );
  }

  function sync(event: StorageEvent) {
    if (event.key === PRACTICE_RECORDS_KEY || event.key === null) load();
  }
  if (getCurrentInstance()) {
    onMounted(() => {
      load();
      window.addEventListener("storage", sync);
    });
    onUnmounted(() => window.removeEventListener("storage", sync));
  }

  return { records, isLoaded, load, save, remove };
}
