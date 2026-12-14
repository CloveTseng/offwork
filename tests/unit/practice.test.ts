import { test, expect, vi, afterEach } from "vitest";
import {
  breathingProgress,
  readPracticeRecords,
  writePracticeRecords,
  MAX_RECORDS,
  summarizeDay,
  fromDateParam,
  addMonths,
  toDateParam,
} from "../../app/utils/practiceRecords";
import {
  readBreathingTargetMinutes,
  saveBreathingTargetMinutes,
} from "../../app/utils/breathing";
import { readSleepTarget, saveSleepTarget } from "../../app/utils/sleep";
import { readReminders, saveReminders } from "../../app/utils/reminders";
import { deviceStore, sessionStore } from "../../app/utils/storage";

afterEach(() => vi.unstubAllGlobals());
function setup() {
  const data = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    },
  });
  return data;
}
test.each([1, 3, 5, 10, 15])("呼吸目標 %i 分鐘以秒數判斷", (minutes) => {
  const goal = minutes * 60;
  for (const seconds of [0, goal - 3, goal - 1]) {
    const result = breathingProgress(seconds, minutes);
    expect(result.reached).toBe(false);
    expect(result.percentage).toBeLessThan(100);
    expect(result.minutes).toBeLessThan(minutes);
  }
  expect(breathingProgress(goal, minutes)).toEqual({
    reached: true,
    percentage: 100,
    minutes,
  });
  expect(breathingProgress(goal + 60, minutes).percentage).toBe(100);
});
test("跨月保留合法日期", () => {
  expect(fromDateParam("2025-02-29")).toBeNull();
  expect(toDateParam(addMonths(new Date(2024, 0, 31), 1))).toBe("2024-02-29");
});
test("讀取舊版紀錄，排除無效資料，依裝置日期統計", () => {
  const data = setup();
  const startedAt = new Date(2025, 11, 31, 23, 59).getTime();
  data.set(
    "practiceRecords",
    JSON.stringify([
      null,
      { type: "breathing", seconds: -5, startedAt },
      { type: "breathing", seconds: 59, startedAt },
      { type: "yelling", seconds: 3, startedAt, peakDb: 80 },
      { type: "yelling", seconds: 2, startedAt: startedAt + 60000 },
    ]),
  );
  expect(summarizeDay(readPracticeRecords(), new Date(startedAt))).toEqual({
    hasPractice: true,
    breathingSeconds: 59,
    yellingCount: 1,
    yellingPeakDb: 80,
  });
  data.set("practiceRecords", "{");
  expect(readPracticeRecords()).toEqual([]);
});
test("只保留最近 2000 筆", () => {
  setup();
  writePracticeRecords(
    Array.from({ length: MAX_RECORDS + 1 }, (_, startedAt) => ({
      type: "yelling",
      seconds: 2,
      startedAt,
    })),
  );
  expect(readPracticeRecords()).toHaveLength(MAX_RECORDS);
  expect(readPracticeRecords()[0]?.startedAt).toBe(1);
});
test("沿用舊目標格式並拒絕超出範圍的值", () => {
  const data = setup();
  saveBreathingTargetMinutes(5);
  saveSleepTarget({ hours: 7, minutes: 30 });
  expect(data.get("breathingTargetMinutes")).toBe("5");
  expect(readBreathingTargetMinutes()).toBe(5);
  expect(readSleepTarget()).toEqual({ hours: 7, minutes: 30 });
  data.set("sleepTarget", '{"hours":24,"minutes":0}');
  data.set("breathingTargetMinutes", "-1");
  expect(readBreathingTargetMinutes()).toBe(3);
  expect(readSleepTarget().hours).toBe(8);
});
test("提醒可全部刪除，無效星期與重複 ID 不會進入畫面", () => {
  const data = setup();
  const first = readReminders()[0]!;
  expect(first.days).toContain("tue");
  saveReminders([]);
  expect(readReminders()).toEqual([]);
  data.set("reminders", JSON.stringify([{ ...first, days: ["bad"] }]));
  expect(readReminders()[0]?.days).toContain("tue");
  data.set("reminders", JSON.stringify([first, first]));
  expect(readReminders()[1]?.id).not.toBe(first.id);
});
test("封鎖儲存空間時保留暫存資料並通知畫面", () => {
  const dispatchEvent = vi.fn();
  vi.stubGlobal("window", {
    dispatchEvent,
    get localStorage() {
      throw new Error();
    },
    get sessionStorage() {
      throw new Error();
    },
  });
  deviceStore.save("key", "a");
  sessionStore.save("key", "b");
  expect(deviceStore.read("key")).toBe("a");
  expect(sessionStore.read("key")).toBe("b");
  sessionStore.save("key", null);
  expect(sessionStore.read("key")).toBeNull();
  expect(dispatchEvent).toHaveBeenCalled();
});
test("伺服器端沒有跨請求暫存", () => {
  deviceStore.save("key", "c");
  expect(deviceStore.read("key")).toBeNull();
});
