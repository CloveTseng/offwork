import type { RouteLocationRaw } from "vue-router";

/**
 * 回到剛才那一頁，給從好幾個地方都能進來的頁面用。
 * 直接開啟（重新整理、貼網址）時站內沒有上一頁，改去 fallback，才不會跳出網站。
 */
export function useGoBack(fallback: () => RouteLocationRaw) {
  const router = useRouter();
  return () => {
    if (window.history.state?.back) router.back();
    else void router.replace(fallback());
  };
}
