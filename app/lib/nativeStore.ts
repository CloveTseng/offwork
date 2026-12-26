import { connectJournal } from "./nativeJournal";
import type { SQLiteDBConnection } from "@capacitor-community/sqlite";
import { deviceStore } from "../utils/storage";
const keys = [
  "practiceRecords",
  "journal.v1",
  "sleepTarget",
  "sleepStart",
  "breathingTargetMinutes",
  "meditationSettings",
  "reminders",
  "journalDrafts",
  "scheduledReminders",
];
type DB = Pick<SQLiteDBConnection, "execute" | "query" | "run">;
export async function connectStore(
  db: DB,
  legacy: Pick<typeof deviceStore, "read" | "save">,
  report: () => void,
) {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS preferences (name TEXT PRIMARY KEY, content TEXT NOT NULL);",
  );
  const cache = new Map<string, string>();
  for (const row of (await db.query("SELECT name, content FROM preferences"))
    .values ?? [])
    cache.set(row.name, row.content);
  async function persist(key: string, value: string | null) {
    if (value === null)
      await db.run("DELETE FROM preferences WHERE name = ?", [key]);
    else
      await db.run(
        "INSERT OR REPLACE INTO preferences (name, content) VALUES (?, ?)",
        [key, value],
      );
  }
  // 確認 SQLite 寫入後才移除舊資料。上次中斷的寫入優先於資料庫。
  for (const key of keys) {
    const old = legacy.read(key);
    const pending = legacy.read("pending:" + key);
    if (pending !== null || (!cache.has(key) && old !== null)) {
      const value = pending !== null ? JSON.parse(pending) : old;
      if (value !== null && typeof value !== "string")
        throw new Error("Invalid pending value");
      await persist(key, value);
      if (value === null) cache.delete(key);
      else cache.set(key, value);
    }
    if (old !== null) legacy.save(key, null);
    if (pending !== null) legacy.save("pending:" + key, null);
  }
  let queue = Promise.resolve(true);
  /** 依序執行；失敗時顯示警告並回傳 false，待寫的內容下次啟動會重試 */
  function enqueue(job: () => Promise<void>) {
    queue = queue.then(job).then(
      () => true,
      () => {
        report();
        return false;
      },
    );
    return queue;
  }
  function save(key: string, value: string | null) {
    if (value === null) cache.delete(key);
    else cache.set(key, value);
    const pending = "pending:" + key;
    const encoded = JSON.stringify(value);
    legacy.save(pending, encoded);
    return enqueue(async () => {
      await persist(key, value);
      if (legacy.read(pending) === encoded) legacy.save(pending, null);
    });
  }
  return {
    enqueue,
    releaseJournal: () => cache.delete("journal.v1"),
    read: (key: string) => cache.get(key) ?? null,
    save,
    /** 每筆都先記在待寫資料裡，中途關掉 App 下次啟動會補完 */
    saveAll(values: Record<string, string>) {
      for (const [key, value] of Object.entries(values)) void save(key, value);
      return true;
    },
    clear: () => Promise.all(keys.map((key) => save(key, null))),
  };
}
export async function openNativeStore() {
  const { SQLiteConnection, CapacitorSQLite } =
    await import("@capacitor-community/sqlite");
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  await sqlite.checkConnectionsConsistency();
  const db = (await sqlite.isConnection("offwork", false)).result
    ? await sqlite.retrieveConnection("offwork", false)
    : await sqlite.createConnection(
        "offwork",
        false,
        "no-encryption",
        1,
        false,
      );
  await db.open();
  const adapter = await connectStore(db, { ...deviceStore }, () =>
    window.dispatchEvent(new Event("offwork:storage-error")),
  );
  const journal = await connectJournal(
    db,
    { ...deviceStore },
    adapter.read("journal.v1"),
    adapter.enqueue,
  );
  adapter.releaseJournal();
  Object.assign(deviceStore, {
    read: adapter.read,
    save: adapter.save,
    saveAll: adapter.saveAll,
    async clear() {
      const done = await Promise.all([adapter.clear(), journal.change(null)]);
      if (done.flat().includes(false)) throw new Error("Clear failed");
    },
    journal,
  });
}
