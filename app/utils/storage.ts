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
  /** 一次寫入多筆。空間不夠時全部還原並回傳 false，不會只寫一半 */
  function saveAll(values: Record<string, string>) {
    // 只還原真的寫進去的，沒動過的不能碰
    const written: [key: string, before: string | null][] = [];
    try {
      for (const [key, value] of Object.entries(values)) {
        const before = window[area].getItem(key);
        window[area].setItem(key, value);
        written.push([key, before]);
      }
    } catch {
      // 先移除再寫回，騰出剛才占用的空間
      for (const [key] of written) window[area].removeItem(key);
      for (const [key, before] of written)
        if (before !== null)
          try {
            window[area].setItem(key, before);
          } catch {
            // 寫不回去就先留在記憶體，畫面和匯出都還讀得到
            if (!pending.has(key)) pending.set(key, before);
            window.dispatchEvent(new Event("offwork:storage-error"));
          }
      return false;
    }
    for (const key of Object.keys(values)) pending.delete(key);
    return true;
  }
  async function clear() {
    pending.clear();
    try {
      window[area].clear();
    } catch {
      // 瀏覽器封鎖儲存空間時，本來就沒有存下任何東西
    }
  }
  // 別的分頁改過同一筆資料時，這裡沒寫成功的舊內容就不能再用，
  // 否則會蓋掉別的分頁的紀錄，或讓已經清除的資料又出現
  if (typeof window !== "undefined")
    window.addEventListener("storage", (event) => {
      if (event.key === null) pending.clear();
      else pending.delete(event.key);
    });
  const store = { read, save, saveAll, readJson, clear };
  return store;
}

export const deviceStore: ReturnType<typeof createStorage> & {
  journal?: Awaited<ReturnType<typeof connectJournal>>;
} = createStorage("localStorage");
export const sessionStore = createStorage("sessionStorage");
