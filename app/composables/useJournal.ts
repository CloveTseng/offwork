import type { JournalEntry } from "~/utils/journal";
export function useJournal() {
  const entries = useState<JournalEntry[] | null>("journal", () => null);
  const list = computed(() => entries.value ?? []);
  let last: string | null | undefined;
  function load() {
    if (deviceStore.journal) {
      if (entries.value === null)
        entries.value = deviceStore.journal.initial.splice(0);
      return;
    }
    const encoded = deviceStore.read("journal.v1");
    if (encoded === last) return;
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
  function persist(next: JournalEntry[], change: JournalEntry | string) {
    entries.value = next;
    if (deviceStore.journal) void deviceStore.journal.change(change);
    else {
      last = JSON.stringify(next);
      deviceStore.save("journal.v1", last);
    }
  }
  function save(entry: JournalEntry) {
    const error = journalError(entry, list.value);
    if (!error) {
      const copy = { ...entry, tags: [...entry.tags] };
      persist([copy, ...list.value.filter((r) => r.id !== entry.id)], copy);
    }
    return error;
  }
  function remove(id: string) {
    persist(
      list.value.filter((r) => r.id !== id),
      id,
    );
  }
  return { list, save, remove };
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
