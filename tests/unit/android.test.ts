import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vitest";
import { connectStore } from "../../app/lib/androidStore";
import {
  notificationSync,
  planNotifications,
} from "../../app/lib/notifications";
import { readReminders } from "../../app/utils/reminders";
function setup() {
  const sql = new DatabaseSync(":memory:");
  const db = {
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
