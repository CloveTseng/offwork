import { afterEach, expect, test, vi } from "vitest";
import {
  createBackup,
  importNotes,
  importText,
  parseBackup,
  planImport,
  recordCountText,
  type Backup,
} from "../../app/utils/backup";
import type { JournalEntry } from "../../app/utils/journal";
import {
  MAX_RECORDS,
  type PracticeRecord,
} from "../../app/utils/practiceRecords";
import { readReminders } from "../../app/utils/reminders";
import { deviceStore } from "../../app/utils/storage";

afterEach(() => vi.unstubAllGlobals());
/** limit：所有內容加起來能存的字數，超過就像瀏覽器一樣丟例外 */
function setup(limit = Infinity) {
  const data = new Map<string, string>();
  vi.stubGlobal("window", {
    dispatchEvent: vi.fn(),
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        const others = [...data].filter(([k]) => k !== key);
        const used = others.reduce((sum, [, v]) => sum + v.length, 0);
        if (used + value.length > limit) throw new Error("QuotaExceededError");
        data.set(key, value);
      },
      removeItem: (key: string) => data.delete(key),
      clear: () => data.clear(),
    },
  });
  return data;
}
const mood: JournalEntry = {
  id: "mood",
  kind: "mood",
  date: "2026-12-16",
  time: "19:00",
  score: 4,
  tags: ["公園"],
  note: '今天的 "咖啡" ☕\n第二行',
};
const sleep: JournalEntry = {
  id: "sleep",
  kind: "sleep",
  date: "2026-12-16",
  time: "07:00",
  bed: "23:00",
  score: 3,
  tags: [],
  note: "",
};
const yell: PracticeRecord = {
  type: "yelling",
  startedAt: 1_000_000,
  seconds: 20,
  peakDb: 88,
};
const read = (text: string) => {
  const backup = parseBackup(text);
  if (typeof backup === "string") throw new Error(backup);
  return backup;
};
const backupOf = (
  journal: unknown[],
  practice: unknown[] = [],
  settings: object = {},
) =>
  read(
    JSON.stringify({ app: "offwork", version: 1, journal, practice, settings }),
  );

test("匯出後在空白裝置匯入，內容和設定都一樣", () => {
  const data = setup();
  const reminders = [{ ...readReminders()[0]!, isNotify: true }];
  const settings = {
    sleepTarget: '{"hours":7,"minutes":30}',
    breathingTargetMinutes: "10",
    meditationSettings: '{"mode":"body","minutes":5,"bell":false}',
    reminders: JSON.stringify(reminders),
  };
  for (const [key, value] of Object.entries(settings)) data.set(key, value);
  data.set("sleepStart", "123");
  const now = new Date("2026-12-18T12:00:00Z");
  const text = createBackup([mood, sleep], [yell], now);
  expect(text).not.toContain("sleepStart");

  data.clear();
  const backup = read(text);
  expect(backup.exportedAt).toEqual(now);
  expect(backup.invalid).toBe(0);
  const plan = planImport(backup, [], []);
  expect(plan.entries).toEqual([mood, sleep]);
  expect(plan.practice).toEqual([yell]);
  expect(plan.settings).toEqual(settings);
  expect(importNotes(plan)).toEqual([]);
  expect(importText(plan)).toBe(
    "心情 1 筆、睡眠 1 筆、練習 1 筆，還有睡眠目標、呼吸時長、冥想設定、提醒",
  );
});

test("沒動過的設定不放進備份", () => {
  setup();
  expect(read(createBackup([], [])).settings).toEqual({});
});

test("同一份備份再匯入一次，不會多出任何東西", () => {
  const data = setup();
  data.set("breathingTargetMinutes", "5");
  const backup = read(createBackup([mood, sleep], [yell]));
  const plan = planImport(backup, [mood, sleep], [yell]);
  expect(plan.entries).toEqual([]);
  expect(plan.practice).toEqual([]);
  expect(importText(plan)).toBe("");
  expect(importNotes(plan)).toEqual(["3 筆這台裝置已經有了，不會重複加入。"]);
});

test("檔案裡自己重複的紀錄只加入一筆", () => {
  setup();
  const plan = planImport(
    backupOf([mood, { ...mood, note: "另一個版本" }], [yell, yell]),
    [],
    [],
  );
  expect(plan.entries).toEqual([mood]);
  expect(plan.practice).toEqual([yell]);
  expect(plan.skipped.existing).toBe(2);
});

test("裝置上已有的紀錄和設定不會被備份蓋掉", () => {
  const data = setup();
  data.set("breathingTargetMinutes", "15");
  const edited = { ...mood, note: "後來改過" };
  const plan = planImport(
    backupOf([mood], [{ ...yell, seconds: 5 }], {
      breathingTargetMinutes: 3,
      sleepTarget: { hours: 6, minutes: 0 },
    }),
    [edited],
    [yell],
  );
  expect(plan.entries).toEqual([]);
  expect(plan.practice).toEqual([]);
  expect(plan.settings).toEqual({ sleepTarget: '{"hours":6,"minutes":0}' });
  expect(plan.keptSettings).toEqual(["breathingTargetMinutes"]);
});

test("和現有睡眠重疊的略過，時間相接的可以加入", () => {
  setup();
  const plan = planImport(
    backupOf([
      { ...sleep, id: "overlap", bed: "22:00", time: "23:30" },
      { ...sleep, id: "nap", bed: "07:00", time: "08:00" },
      { ...sleep, id: "nap2", bed: "07:30", time: "09:00" },
    ]),
    [{ ...sleep, date: "2026-12-16", bed: "23:00" }],
    [],
  );
  // 12/16 22:00–23:30 和 12/15 23:00–12/16 07:00 沒有重疊
  expect(plan.entries.map((r) => r.id)).toEqual(["overlap", "nap"]);
  expect(plan.skipped.overlapping).toBe(1);
  const night = planImport(
    backupOf([{ ...sleep, id: "again", bed: "00:30" }]),
    [sleep],
    [],
  );
  expect(night.entries).toEqual([]);
  expect(night.skipped.overlapping).toBe(1);
});

test("練習紀錄超過上限時，留下現有的和備份裡最新的", () => {
  setup();
  const records = (count: number, from: number) =>
    Array.from({ length: count }, (_, i) => ({ ...yell, startedAt: from + i }));
  const existing = records(MAX_RECORDS - 2, 10_000);
  const plan = planImport(
    backupOf([], [...records(3, 1), ...records(2, 50_000)]),
    [],
    existing,
  );
  expect(plan.practice.map((r) => r.startedAt)).toEqual([50_000, 50_001]);
  expect(plan.skipped.overflow).toBe(3);
  expect(importNotes(plan)).toEqual([
    "練習紀錄最多保留 2,000 筆，備份裡有 3 筆放不下。",
  ]);
});

test("壞掉、別的 App 或較新版本的檔案都不能匯入", () => {
  setup();
  const valid = JSON.parse(createBackup([mood], [yell]));
  const cases: [content: unknown, reason: string][] = [
    ["{", "讀不出內容"],
    ["", "讀不出內容"],
    ["null", "不是 OFFWORK"],
    ["[]", "不是 OFFWORK"],
    ['{"journal":[]}', "不是 OFFWORK"],
    [{ ...valid, version: 2 }, "較新的版本"],
    [{ ...valid, version: "1" }, "不完整"],
    [{ ...valid, journal: undefined }, "不完整"],
    [{ ...valid, practice: {} }, "不完整"],
    [{ ...valid, settings: null }, "不完整"],
  ];
  for (const [content, reason] of cases)
    expect(
      parseBackup(
        typeof content === "string" ? content : JSON.stringify(content),
      ),
    ).toContain(reason);
});

test("略過格式不對的紀錄和設定，多餘的欄位不會存進來", () => {
  setup();
  const backup = backupOf(
    [null, { ...mood, score: 9 }, { ...mood, evil: "x" }, sleep],
    [
      { ...yell, seconds: -1 },
      { ...yell, startedAt: 1e300 },
      { ...yell, techniqueId: {}, evil: "x" },
    ],
    { sleepTarget: { hours: 99 }, reminders: [{}], other: 1 },
  );
  expect(backup.journal).toEqual([mood, sleep]);
  expect(backup.practice).toEqual([yell]);
  expect(backup.settings).toEqual({});
  expect(backup.invalid).toBe(4);
  expect(backup.exportedAt).toBeNull();
});

test("空間不夠時整批還原，不會只寫一半", () => {
  const data = setup(40);
  data.set("a", "1".repeat(10));
  data.set("b", "2".repeat(10));
  const before = new Map(data);
  expect(
    deviceStore.saveAll({ a: "3".repeat(15), c: "4", b: "5".repeat(30) }),
  ).toBe(false);
  expect(data).toEqual(before);
  expect(deviceStore.saveAll({ a: "3", c: "4" })).toBe(true);
  expect([...data.keys()].sort()).toEqual(["a", "b", "c"]);
});

test("完全寫不進去時，原本的資料不動；還原失敗的留在記憶體", () => {
  const data = setup();
  data.set("a", "1");
  data.set("b", "2");
  const storage = window.localStorage;
  const write = storage.setItem;
  storage.setItem = () => {
    throw new Error("SecurityError");
  };
  expect(deviceStore.saveAll({ a: "3", b: "4" })).toBe(false);
  expect([...data]).toEqual([
    ["a", "1"],
    ["b", "2"],
  ]);
  // 第一筆寫得進去，之後全部失敗
  let left = 1;
  storage.setItem = (key, value) => {
    if (left-- <= 0) throw new Error("SecurityError");
    write(key, value);
  };
  expect(deviceStore.saveAll({ a: "3", b: "4" })).toBe(false);
  expect(data.get("b")).toBe("2");
  expect(deviceStore.read("a")).toBe("1");
  storage.setItem = write;
  deviceStore.save("a", "1");
});

test("清除會連同存不進去、只留在記憶體的內容一起清掉", async () => {
  const data = setup(5);
  deviceStore.save("a", "1234");
  deviceStore.save("b", "123456");
  expect(deviceStore.read("b")).toBe("123456");
  await deviceStore.clear();
  expect(data.size).toBe(0);
  expect(deviceStore.read("a")).toBeNull();
  expect(deviceStore.read("b")).toBeNull();
});

test("筆數說明只列出有紀錄的種類", () => {
  expect(recordCountText([], [])).toBe("");
  expect(recordCountText([sleep], [])).toBe("睡眠 1 筆");
  expect(recordCountText([], Array<PracticeRecord>(1234).fill(yell))).toBe(
    "練習 1,234 筆",
  );
});

test("檔案很大也能很快算完", () => {
  setup();
  const entries = Array.from({ length: 4000 }, (_, i) => {
    const date = new Date(2010, 0, 1 + i);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      ...sleep,
      id: "s" + i,
      date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    };
  });
  const backup: Backup = backupOf(entries);
  const start = performance.now();
  expect(planImport(backup, [], []).entries).toHaveLength(4000);
  expect(performance.now() - start).toBeLessThan(2000);
});
