import { Capacitor } from "@capacitor/core";

async function acquire() {
  if (Capacitor.isNativePlatform()) {
    const { KeepAwake } = await import("@capacitor-community/keep-awake");
    await KeepAwake.keepAwake();
    return () => KeepAwake.allowSleep();
  }
  const lock = await navigator.wakeLock?.request("screen");
  return () => lock?.release();
}

/**
 * 練習進行中讓螢幕保持亮著。手機自動鎖定會把練習切到背景而暫停，
 * 呼吸和冥想又不需要碰螢幕，很容易在中途鎖住。
 *
 * 瀏覽器不支援或拒絕時（例如省電模式）維持系統原本的鎖定時間，不影響練習。
 */
export function useKeepAwake(active: () => boolean) {
  let release: Awaited<ReturnType<typeof acquire>> | undefined;
  // 取得與釋放都是非同步，排隊執行才不會在快速暫停、繼續時留下沒放掉的鎖
  let queue = Promise.resolve();
  function set(on: boolean) {
    queue = queue
      .then(async () => {
        if (on) release ??= await acquire();
        else {
          const done = release;
          release = undefined;
          await done?.();
        }
      })
      .catch(() => {});
  }
  watch(active, set);
  onMounted(() => {
    if (active()) set(true);
  });
  onUnmounted(() => set(false));
}
