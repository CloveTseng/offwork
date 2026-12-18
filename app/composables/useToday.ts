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

/**
 * 頁面上選取的日期，和網址的 ?date=YYYY-MM-DD 保持一致（今天不寫進網址）。
 * 網址是唯一的依據：重新整理會留在同一天，點通知或底部選單回到同一頁則會跳回今天。
 */
export function usePracticeDate() {
  const route = useRoute();
  const router = useRouter();
  const { path } = route;
  const today = useToday();
  const selectedDate = ref(today.value);
  const isToday = computed(() => isSameDay(selectedDate.value, today.value));
  /** 頁面是建置時產生的，掛載前的日期是建置那天；true 之後才是使用者的日期 */
  const isReady = ref(false);
  watch(
    today,
    (next, previous) => {
      if (isSameDay(selectedDate.value, previous) || selectedDate.value > next)
        selectedDate.value = next;
    },
    { flush: "sync" },
  );
  function readUrl() {
    const requested = fromDateParam(route.query.date);
    const next =
      requested && requested <= today.value ? requested : today.value;
    if (!isSameDay(selectedDate.value, next)) selectedDate.value = next;
  }
  onMounted(() => {
    readUrl();
    isReady.value = true;
    watch(() => route.query.date, readUrl);
    watch(selectedDate, () => {
      // 正在換頁時網址已經是下一頁的，不能動
      if (router.currentRoute.value.path !== path) return;
      const { date: _, ...query } = route.query;
      void router.replace({
        query: isToday.value
          ? query
          : { ...query, date: toDateParam(selectedDate.value) },
      });
    });
  });
  return { today, selectedDate, isToday, isReady };
}

export function useTodaySummary() {
  const today = useToday();
  const { records } = usePracticeRecords();
  return computed(() => summarizeDay(records.value, today.value));
}
