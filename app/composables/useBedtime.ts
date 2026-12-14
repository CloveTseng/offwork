// 只記下使用者按鈕的時間，醒來確認後才寫入睡眠紀錄。
export function useBedtime() {
  const bedtime = useState<Date | null>("bedtime", () => null);
  const key = "sleepStart";
  function load() {
    const value = Number(deviceStore.read(key));
    bedtime.value =
      value > 0 && Number.isFinite(new Date(value).getTime())
        ? new Date(value)
        : null;
  }
  function sync(e: StorageEvent) {
    if (e.key === key || e.key === null) load();
  }
  onMounted(() => {
    load();
    window.addEventListener("storage", sync);
  });
  onUnmounted(() => window.removeEventListener("storage", sync));
  function setBedtime(time: Date | null) {
    bedtime.value = time;
    deviceStore.save(key, time ? String(time.getTime()) : null);
  }
  return { bedtime, setBedtime };
}
