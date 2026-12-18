import type { JournalEntry } from "~/utils/journal";
// 最後一次讀到或寫入的內容，沒有變就不必重新解析。所有元件共用同一份，
// 各記各的會把「別的分頁改回原本內容」誤認為沒有變。只在瀏覽器端寫入。
let last: string | null | undefined;
export function useJournal() {
  const entries = useState<JournalEntry[] | null>("journal", () => null);
  const list = computed(() => entries.value ?? []);
  function load() {
    if (deviceStore.journal) {
      if (entries.value === null)
        entries.value = deviceStore.journal.initial.splice(0);
      return;
    }
    const encoded = deviceStore.read("journal.v1");
    if (encoded === last && entries.value) return;
    last = encoded;
    let raw: unknown;
    try {
      raw = JSON.parse(encoded ?? "null");
    } catch {
      raw = null;
    }
    entries.value = Array.isArray(raw) ? raw.filter(validEntry) : [];
  }
  function sync(event: StorageEvent) {
    if (event.key === "journal.v1" || event.key === null) load();
  }
  onMounted(() => {
    load();
    if (!deviceStore.journal) window.addEventListener("storage", sync);
  });
  onUnmounted(() => window.removeEventListener("storage", sync));
  /** 匯入：和其他設定一起寫入。空間不夠時全部不寫，回傳 false */
  function insert(added: JournalEntry[], others: Record<string, string>) {
    load();
    const next = [...added, ...list.value];
    if (deviceStore.journal) {
      deviceStore.saveAll(others);
      // 資料庫以後寫入的排前面，倒過來寫，重開 App 後的順序才會一樣
      if (added.length)
        void deviceStore.journal.change(...added.slice().reverse());
    } else {
      const encoded = JSON.stringify(next);
      if (!deviceStore.saveAll({ ...others, "journal.v1": encoded }))
        return false;
      last = encoded;
    }
    entries.value = next;
    return true;
  }
  /** 裝置上的資料已經清掉後，讓畫面跟著清空 */
  function reset() {
    last = null;
    entries.value = [];
  }
  function persist(next: JournalEntry[], change: JournalEntry | string) {
    entries.value = next;
    if (deviceStore.journal) void deviceStore.journal.change(change);
    else {
      last = JSON.stringify(next);
      deviceStore.save("journal.v1", last);
    }
  }
  function save(entry: JournalEntry) {
    load();
    const error = journalError(entry, list.value);
    if (!error) {
      const copy = { ...entry, tags: [...entry.tags] };
      persist([copy, ...list.value.filter((r) => r.id !== entry.id)], copy);
    }
    return error;
  }
  function remove(id: string) {
    load();
    persist(
      list.value.filter((r) => r.id !== id),
      id,
    );
  }
  return { list, load, save, remove, insert, reset };
}
export function useDailyJournal(date: Ref<Date>) {
  const { list } = useJournal();
  const target = ref(DEFAULT_SLEEP_TARGET);
  onMounted(() => {
    target.value = readSleepTarget();
  });
  const goal = computed(() => target.value.hours * 60 + target.value.minutes);
  const day = computed(() =>
    journalSummary(list.value, toDateParam(date.value)),
  );
  return { day, goal };
}
