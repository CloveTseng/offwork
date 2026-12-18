import type { SQLiteDBConnection } from "@capacitor-community/sqlite";
import { validEntry, type JournalEntry } from "../utils/journal";
import type { deviceStore } from "../utils/storage";

/** 紀錄＝新增或更新，字串＝刪除這個 id，null＝全部刪除 */
type Change = JournalEntry | string | null;
const pendingKey = "pending:journal.rows";
const upsert = (entry: JournalEntry) => ({
  statement:
    "INSERT OR REPLACE INTO journal_entries (id, day, kind, content) VALUES (?, ?, ?, ?)",
  values: [entry.id, entry.date, entry.kind, JSON.stringify(entry)],
});
/** 解析失敗或格式不對時回傳 null */
function parseEntry(content: string) {
  try {
    const entry: unknown = JSON.parse(content);
    return validEntry(entry) ? entry : null;
  } catch {
    return null;
  }
}
function operation(change: Change) {
  // 連讀不出來的壞資料列也一起刪掉
  if (change === null)
    return { statement: "DELETE FROM journal_entries", values: [] };
  if (typeof change === "string")
    return {
      statement: "DELETE FROM journal_entries WHERE id = ?",
      values: [change],
    };
  return upsert(change);
}

export async function connectJournal(
  db: Pick<SQLiteDBConnection, "execute" | "executeSet" | "query">,
  storage: Pick<typeof deviceStore, "read" | "save">,
  previous: string | null,
  enqueue: (job: () => Promise<void>) => Promise<boolean>,
) {
  await db.execute(`CREATE TABLE IF NOT EXISTS journal_entries (
    seq INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, day TEXT NOT NULL, kind TEXT NOT NULL, content TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS journal_day ON journal_entries(day,kind);`);
  if (previous !== null) {
    const entries: unknown = JSON.parse(previous);
    if (
      !Array.isArray(entries) ||
      !entries.every(validEntry) ||
      new Set(entries.map((r) => r.id)).size !== entries.length
    )
      throw new Error("Invalid legacy journal");
    // 舊陣列最新在前，依相反順序插入。刪除舊鍵和匯入資料共用同一筆交易。
    await db.executeSet(
      [
        ...entries.reverse().map(upsert),
        {
          statement: "DELETE FROM preferences WHERE name = ?",
          values: ["journal.v1"],
        },
      ],
      true,
    );
  }
  const replay: unknown = JSON.parse(storage.read(pendingKey) ?? "[]");
  if (
    !Array.isArray(replay) ||
    !replay.every((c) => c === null || typeof c === "string" || validEntry(c))
  )
    throw new Error("Invalid pending journal");
  if (replay.length) {
    await db.executeSet(replay.map(operation), true);
    storage.save(pendingKey, null);
  }
  const rows = await db.query(
    "SELECT content FROM journal_entries ORDER BY seq DESC",
  );
  // 壞掉的單筆紀錄略過不顯示，資料列留在資料庫裡；為了一筆就擋住整個 App，其他紀錄也看不到
  const initial = (rows.values ?? []).flatMap(
    (row) => parseEntry(row.content) ?? [],
  );
  const pending: Change[] = [];
  function checkpoint() {
    storage.save(pendingKey, pending.length ? JSON.stringify(pending) : null);
  }
  return {
    initial,
    change(...changes: Change[]) {
      for (const change of changes) pending.push(change);
      checkpoint();
      return enqueue(async () => {
        const batch = pending.slice();
        if (!batch.length) return;
        await db.executeSet(batch.map(operation), true);
        pending.splice(0, batch.length);
        checkpoint();
      });
    },
  };
}
