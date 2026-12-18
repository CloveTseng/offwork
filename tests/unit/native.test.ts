import { connectJournal } from "../../app/lib/nativeJournal";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vitest";
import { connectStore } from "../../app/lib/nativeStore";
import {
  notificationSync,
  planNotifications,
} from "../../app/lib/notifications";
import { readReminders } from "../../app/utils/reminders";
function setup() {
  const sql = new DatabaseSync(":memory:");
  const db = {
    executeSet: async (batch: { statement?: string; values?: any[] }[]) => {
      sql.exec("BEGIN");
      try {
        for (const op of batch)
          sql.prepare(op.statement!).run(...(op.values ?? []));
        sql.exec("COMMIT");
        return {};
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
    execute: async (s: string) => {
      sql.exec(s);
      return {};
    },
    query: async (s: string) => ({ values: sql.prepare(s).all() }),
    run: async (s: string, v: string[] = []) => {
      sql.prepare(s).run(...v);
      return {};
    },
  };
  const map = new Map<string, string>();
  const storage = {
    read: (k: string) => map.get(k) ?? null,
    save: (k: string, v: string | null) => {
      if (v === null) map.delete(k);
      else map.set(k, v);
    },
    readJson: () => null,
  };
  return { db, map, storage, sql };
}
test("SQLite 移轉、連續更新、重新讀取與刪除", async () => {
  const { db, map, storage, sql } = setup();
  map.set("journal.v1", "舊紀錄");
  const fail = vi.fn();
  const a = await connectStore(db, storage, fail);
  expect(map.size).toBe(0);
  expect(a.read("journal.v1")).toBe("舊紀錄");
  const note = JSON.stringify([{ note: "今天的 Mike's café ☕" }]);
  await Promise.all([a.save("journal.v1", "[]"), a.save("journal.v1", note)]);
  const b = await connectStore(db, storage, fail);
  expect(b.read("journal.v1")).toBe(note);
  await b.save("journal.v1", null);
  expect((await connectStore(db, storage, fail)).read("journal.v1")).toBeNull();
  expect(fail).not.toHaveBeenCalled();
  sql.close();
});
test("SQLite 寫入失敗保留待寫資料，重啟能恢復", async () => {
  const { db, map, storage, sql } = setup();
  const report = vi.fn();
  const store = await connectStore(db, storage, report);
  vi.spyOn(db, "run").mockRejectedValueOnce(new Error());
  await store.save("sleepStart", "123");
  expect(report).toHaveBeenCalled();
  expect(map.has("pending:sleepStart")).toBe(true);
  expect((await connectStore(db, storage, report)).read("sleepStart")).toBe(
    "123",
  );
  expect(map.size).toBe(0);
  sql.close();
});
const item = { ...readReminders()[0]!, isNotify: true };
test("依星期排程並轉換午夜、中午及下午", () => {
  const plan = planNotifications([
    { ...item, hour: 0, isMorning: true, days: ["sun"] },
    { ...item, hour: 0, days: ["tue"] },
    { ...item, days: ["sat"] },
    ...readReminders(),
  ]);
  expect(
    plan.map((n) => [n.schedule?.on?.weekday, n.schedule?.on?.hour]),
  ).toEqual([
    [1, 0],
    [3, 12],
    [7, 18],
  ]);
  expect(new Set(plan.map((n) => n.id)).size).toBe(3);
  expect(plan.every((n) => n.isExactNotification === false)).toBe(true);
  // iOS 沒有 sound 就不會出聲；Android 沒有 allowWhileIdle 的話，排程後第一次也不會喚醒手機
  expect(plan.every((n) => n.sound && n.schedule?.allowWhileIdle)).toBe(true);
});
test("拒絕權限時不排程，重新開啟再排程，關閉時清除", async () => {
  const api = {
    cancelAll: vi.fn(async () => {}),
    checkPermissions: vi.fn(async () => ({ display: "granted" as const })),
    areEnabled: vi.fn(async () => ({ value: true })),
    schedule: vi.fn(async () => ({ notifications: [] })),
  };
  const report = vi.fn();
  const sync = notificationSync(api, report);
  api.areEnabled.mockResolvedValueOnce({ value: false });
  await sync([item]);
  expect(api.schedule).not.toHaveBeenCalled();
  await Promise.all([sync([item]), sync([])]);
  expect(api.cancelAll).toHaveBeenCalledTimes(3);
  expect(api.schedule).toHaveBeenCalledTimes(1);
  expect(api.schedule.mock.invocationCallOrder[0]).toBeLessThan(
    api.cancelAll.mock.invocationCallOrder[2]!,
  );
});

const sample = {
  id: "a",
  date: "2026-12-14",
  kind: "mood" as const,
  time: "10:00",
  note: "it's ok",
  tags: [],
  score: 3,
};
test("journal migration rolls back on failure and preserves order on retry", async () => {
  const { db, storage, map, sql } = setup();
  const entries = [sample, { ...sample, kind: "sleep", bed: "23:30", id: "b" }];
  map.set("journal.v1", JSON.stringify(entries));
  const store = await connectStore(db, storage, vi.fn());
  const open = () =>
    connectJournal(db, storage, store.read("journal.v1"), store.enqueue);
  sql.exec(
    "CREATE TRIGGER block BEFORE DELETE ON preferences BEGIN SELECT RAISE(ABORT,'blocked'); END;",
  );
  await expect(open()).rejects.toThrow();
  expect(sql.prepare("SELECT * FROM journal_entries").all()).toHaveLength(0);
  expect(sql.prepare("SELECT * FROM preferences").all()).toHaveLength(1);
  sql.exec("DROP TRIGGER block");
  const j = await open();
  expect(j.initial).toEqual(entries);
  expect(sql.prepare("SELECT * FROM preferences").all()).toHaveLength(0);
  const calls = vi.spyOn(db, "executeSet");
  await j.change({ ...sample, note: "edited" });
  expect(calls.mock.calls[0]![0]).toHaveLength(1);
  await j.change("b");
  expect(
    (await connectJournal(db, storage, null, store.enqueue)).initial,
  ).toEqual([{ ...sample, note: "edited" }]);
  sql.close();
});
test("journal retries interrupted changes and serializes concurrent writes", async () => {
  const { db, storage, map, sql } = setup();
  const report = vi.fn();
  const store = await connectStore(db, storage, report);
  const open = () => connectJournal(db, storage, null, store.enqueue);
  const j = await open();
  vi.spyOn(db, "executeSet").mockRejectedValueOnce(new Error());
  await j.change(sample);
  expect(report).toHaveBeenCalledOnce();
  expect(map.size).toBe(1);
  const reopened = await open();
  expect(reopened.initial).toEqual([sample]);
  expect(map.size).toBe(0);
  await Promise.all([
    reopened.change({ ...sample, id: "c" }),
    reopened.change("a"),
    reopened.change({ ...sample, id: "d" }),
  ]);
  expect((await open()).initial.map((r) => r.id)).toEqual(["d", "c"]);
  sql.close();
});

test("editing one of 5000 journal entries writes only that row", async () => {
  const { db, storage, sql } = setup();
  const store = await connectStore(db, storage, vi.fn());
  const legacy = JSON.stringify(
    Array.from({ length: 5000 }, (_, i) => ({ ...sample, id: String(i) })),
  );
  const journal = await connectJournal(db, storage, legacy, store.enqueue);
  expect(journal.initial).toHaveLength(5000);
  const write = vi.spyOn(db, "executeSet");
  const updated = { ...sample, id: "125", note: "updated" };
  await journal.change(updated);
  expect(write.mock.calls[0]![0]).toHaveLength(1);
  expect(write.mock.calls[0]![0][0]!.values?.[3]).toEqual(
    JSON.stringify(updated),
  );
  expect(
    sql.prepare("SELECT count(*) AS n FROM journal_entries").get()?.n,
  ).toBe(5000);
  sql.close();
});

test("壞掉的單筆紀錄略過不顯示，也不會被刪掉", async () => {
  const { db, storage, sql } = setup();
  const store = await connectStore(db, storage, vi.fn());
  const open = () => connectJournal(db, storage, null, store.enqueue);
  const journal = await open();
  await journal.change(sample);
  const insert = sql.prepare(
    "INSERT INTO journal_entries (id, day, kind, content) VALUES (?, '', '', ?)",
  );
  insert.run("broken", "{");
  insert.run("long", JSON.stringify({ ...sample, note: "a".repeat(301) }));
  expect((await open()).initial).toEqual([sample]);
  expect(
    sql.prepare("SELECT count(*) AS n FROM journal_entries").get()?.n,
  ).toBe(3);
  sql.close();
});

test("匯入一次寫入多筆，重開後順序和畫面一樣", async () => {
  const { db, storage, map, sql } = setup();
  const store = await connectStore(db, storage, vi.fn());
  const open = () => connectJournal(db, storage, null, store.enqueue);
  const journal = await open();
  await journal.change(sample);
  const write = vi.spyOn(db, "executeSet");
  const added = [
    { ...sample, id: "c" },
    { ...sample, id: "b" },
  ];
  await journal.change(...added.slice().reverse());
  expect(write).toHaveBeenCalledTimes(1);
  expect((await open()).initial.map((r) => r.id)).toEqual(["c", "b", "a"]);
  expect(store.saveAll({ sleepTarget: "1", reminders: "2" })).toBe(true);
  await store.save("sleepStart", "3");
  const reopened = await connectStore(db, storage, vi.fn());
  expect(reopened.read("sleepTarget")).toBe("1");
  expect(reopened.read("reminders")).toBe("2");
  expect(map.size).toBe(0);
  sql.close();
});

test("清除全部資料，連讀不出來的資料列也刪掉；中途失敗重開會補完", async () => {
  const { db, storage, map, sql } = setup();
  const report = vi.fn();
  const store = await connectStore(db, storage, report);
  const open = () => connectJournal(db, storage, null, store.enqueue);
  const journal = await open();
  await journal.change(sample);
  await store.save("sleepStart", "1");
  sql
    .prepare(
      "INSERT INTO journal_entries (id, day, kind, content) VALUES (?, ?, ?, ?)",
    )
    .run("broken", "", "", "{");
  const rows = () =>
    sql
      .prepare(
        "SELECT (SELECT count(*) FROM journal_entries) + (SELECT count(*) FROM preferences) AS n",
      )
      .get()?.n;
  expect(rows()).toBe(3);
  vi.spyOn(db, "executeSet").mockRejectedValueOnce(new Error());
  const done = await Promise.all([store.clear(), journal.change(null)]);
  expect(done.flat()).toContain(false);
  expect(report).toHaveBeenCalledOnce();
  expect(store.read("sleepStart")).toBeNull();
  expect(rows()).toBe(2);
  expect((await open()).initial).toEqual([]);
  expect(rows()).toBe(0);
  expect(map.size).toBe(0);
  sql.close();
});
