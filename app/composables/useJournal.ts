import type { JournalEntry } from "~/utils/journal";
export function useJournal() {
  const entries = useState<JournalEntry[] | null>("journal", () => null);
  const list = computed(() => entries.value ?? []);
  function load() {
    const raw = deviceStore.readJson("journal.v1");
    entries.value = Array.isArray(raw) ? raw.filter(validEntry) : [];
  }
  function sync(event: StorageEvent) {
    if (event.key === "journal.v1" || event.key === null) load();
  }
  onMounted(() => {
    load();
    window.addEventListener("storage", sync);
  });
  onUnmounted(() => window.removeEventListener("storage", sync));
  function persist(next: JournalEntry[]) {
    entries.value = next;
    deviceStore.save("journal.v1", JSON.stringify(next));
  }
  function save(entry: JournalEntry) {
    const error = journalError(entry, list.value);
    if (!error)
      persist([
        { ...entry, tags: [...entry.tags] },
        ...list.value.filter((r) => r.id !== entry.id),
      ]);
    return error;
  }
  function remove(id: string) {
    persist(list.value.filter((r) => r.id !== id));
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
