import type { connectJournal } from "../lib/nativeJournal";
// 同一頁內即使瀏覽器拒絕寫入，仍能讀回剛設定的值。伺服器端不快取個人資料。
function createStorage(area: "localStorage" | "sessionStorage") {
  const pending = new Map<string, string | null>();
  function read(key: string) {
    if (typeof window === "undefined") return null;
    if (pending.has(key)) return pending.get(key) ?? null;
    try {
      return window[area].getItem(key);
    } catch {
      return null;
    }
  }
  function save(key: string, value: string | null) {
    if (typeof window === "undefined") return;
    try {
      if (value === null) window[area].removeItem(key);
      else window[area].setItem(key, value);
      pending.delete(key);
    } catch {
      pending.set(key, value);
      window.dispatchEvent(new Event("offwork:storage-error"));
    }
  }
  function readJson(key: string): unknown {
    try {
      return JSON.parse(store.read(key) ?? "null");
    } catch {
      return null;
    }
  }
  const store = { read, save, readJson };
  return store;
}

export const deviceStore: ReturnType<typeof createStorage> & {
  journal?: Awaited<ReturnType<typeof connectJournal>>;
} = createStorage("localStorage");
export const sessionStore = createStorage("sessionStorage");
