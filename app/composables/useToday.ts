// 預渲染日期可能與裝置不同，掛載時以裝置的本地日期校正。
export function useToday() {
  const today = useState("today", () => startOfDay(new Date()));
  let timer: ReturnType<typeof setTimeout>;
  function refresh() {
    const now = new Date();
    const day = startOfDay(now);
    if (today.value.getTime() !== day.getTime()) today.value = day;
    clearTimeout(timer);
    timer = setTimeout(refresh, addDays(day, 1).getTime() - now.getTime());
  }
  onMounted(() => {
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
  });
  onUnmounted(() => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  });
  return today;
}

export function usePracticeDate(query?: unknown) {
  const today = useToday();
  const requested = fromDateParam(query);
  const selectedDate = ref(today.value);
  const isToday = computed(() => isSameDay(selectedDate.value, today.value));
  watch(
    today,
    (next, previous) => {
      if (isSameDay(selectedDate.value, previous) || selectedDate.value > next)
        selectedDate.value = next;
    },
    { flush: "sync" },
  );
  onMounted(() => {
    if (requested && requested <= today.value) selectedDate.value = requested;
  });
  return { today, selectedDate, isToday };
}

export function useTodaySummary() {
  const today = useToday();
  const { records } = usePracticeRecords();
  return computed(() => summarizeDay(records.value, today.value));
}
