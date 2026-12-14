import type { SQLiteDBConnection } from "@capacitor-community/sqlite";
import { validEntry, type JournalEntry } from "../utils/journal";
import type { deviceStore } from "../utils/storage";

type Change = JournalEntry | string;
const pendingKey = "pending:journal.rows";
const upsert = (entry: JournalEntry) => ({
  statement:
    "INSERT OR REPLACE INTO journal_entries (id, day, kind, content) VALUES (?, ?, ?, ?)",
  values: [entry.id, entry.date, entry.kind, JSON.stringify(entry)],
});
const operation = (change: Change) =>
  typeof change === "string"
    ? {
        statement: "DELETE FROM journal_entries WHERE id = ?",
        values: [change],
      }
    : upsert(change);

export async function connectJournal(
  db: Pick<SQLiteDBConnection, "execute" | "executeSet" | "query">,
  storage: Pick<typeof deviceStore, "read" | "save">,
  previous: string | null,
  enqueue: (job: () => Promise<void>) => Promise<void>,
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
    !replay.every((c) => typeof c === "string" || validEntry(c))
  )
    throw new Error("Invalid pending journal");
  if (replay.length) {
    await db.executeSet(replay.map(operation), true);
    storage.save(pendingKey, null);
  }
  const rows = await db.query(
    "SELECT content FROM journal_entries ORDER BY seq DESC",
  );
  const initial = (rows.values ?? []).map((row) => {
    const entry: unknown = JSON.parse(row.content);
    if (!validEntry(entry)) throw new Error("Invalid journal row");
    return entry;
  });
  const pending: Change[] = [];
  function checkpoint() {
    storage.save(pendingKey, pending.length ? JSON.stringify(pending) : null);
  }
  return {
    initial,
    change(change: Change) {
      pending.push(change);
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
