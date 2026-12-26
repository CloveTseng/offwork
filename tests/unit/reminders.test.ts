import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { showReminder, watchReminders } from "../../app/lib/webReminders";
import { remindersCalendar } from "../../app/utils/calendar";
import {
  WORKDAYS,
  nextOccurrence,
  nextReminder,
  type Reminder,
} from "../../app/utils/reminders";

const reminder: Reminder = {
  id: "1",
  type: "下班儀式",
  hour: 6,
  min: 0,
  isMorning: false,
  days: WORKDAYS,
  isNotify: true,
};
// 2026-12-25 是星期五
const friday = (hour: number, minute = 0, second = 0) =>
  new Date(2026, 11, 25, hour, minute, second);

test("下一次提醒：當天還沒到、剛好到點、跳過週末、只選一天", () => {
  expect(nextOccurrence(reminder, friday(17, 59))).toEqual(friday(18));
  expect(nextOccurrence(reminder, friday(18))).toEqual(
    new Date(2026, 11, 28, 18),
  );
  expect(nextOccurrence({ ...reminder, days: ["fri"] }, friday(18, 1))).toEqual(
    new Date(2027, 0, 1, 18),
  );
});
test("12 點分得清中午和半夜", () => {
  const twelve = { ...reminder, hour: 0 };
  expect(nextOccurrence(twelve, friday(9))).toEqual(friday(12));
  expect(
    nextOccurrence({ ...twelve, isMorning: true, days: ["sat"] }, friday(9)),
  ).toEqual(new Date(2026, 11, 26, 0));
});
test("沒開啟或沒選星期就不會響，多筆時取最快的", () => {
  expect(
    nextOccurrence({ ...reminder, isNotify: false }, friday(9)),
  ).toBeNull();
  expect(nextOccurrence({ ...reminder, days: [] }, friday(9))).toBeNull();
  const saturday = { ...reminder, id: "2", hour: 8, days: ["sat"] };
  expect(nextReminder([saturday, reminder], friday(9))?.reminder.id).toBe("1");
  expect(nextReminder([saturday, reminder], friday(19))?.reminder.id).toBe("2");
  expect(nextReminder([], friday(9))).toBeUndefined();
});

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
test("網頁開著時準時響一次，關掉後不再響", () => {
  vi.setSystemTime(friday(17, 58));
  let list = [reminder];
  const fire = vi.fn();
  watchReminders(() => list, fire);
  vi.advanceTimersByTime(119_000);
  expect(fire).not.toHaveBeenCalled();
  vi.advanceTimersByTime(2_000);
  expect(fire).toHaveBeenCalledExactlyOnceWith(reminder, friday(18));
  vi.advanceTimersByTime(3_600_000);
  expect(fire).toHaveBeenCalledTimes(1);

  list = [{ ...reminder, isNotify: false }];
  vi.advanceTimersByTime(4 * 24 * 3_600_000);
  expect(fire).toHaveBeenCalledTimes(1);
});
test("剛設定成已經過去的時間不會補響；電腦睡太久也不補", () => {
  // 網頁在 18:00 之前就開著，18:05 才設定 18:00 的提醒
  vi.setSystemTime(friday(17, 58));
  const fire = vi.fn();
  let list: Reminder[] = [];
  const refresh = watchReminders(() => list, fire);
  vi.setSystemTime(friday(18, 5));
  list = [reminder];
  refresh();
  vi.advanceTimersByTime(60_000);
  expect(fire).not.toHaveBeenCalled();

  const night = { ...reminder, hour: 9 };
  list = [night];
  refresh();
  // 睡眠時計時器停住：時間直接跳過，醒來後才觸發
  vi.setSystemTime(friday(21, 10));
  vi.advanceTimersByTime(31_000);
  expect(fire).toHaveBeenCalledTimes(1);
  list = [{ ...night, hour: 10 }];
  refresh();
  vi.setSystemTime(friday(23));
  vi.advanceTimersByTime(31_000);
  expect(fire).toHaveBeenCalledTimes(1);
});

test("開了好幾個分頁，同一次提醒只跳一則，下一次照常", () => {
  const saved = new Map<string, string>();
  const Notification = Object.assign(vi.fn(), { permission: "granted" });
  vi.stubGlobal("Notification", Notification);
  vi.stubGlobal("navigator", { userAgent: "Chrome" });
  vi.stubGlobal("window", {
    Notification,
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    },
  });
  showReminder(reminder, friday(18), vi.fn());
  showReminder(reminder, friday(18), vi.fn());
  expect(Notification).toHaveBeenCalledTimes(1);
  showReminder(reminder, new Date(2026, 11, 28, 18), vi.fn());
  expect(Notification).toHaveBeenCalledTimes(2);
});

// 結尾有沒有斜線都要能組出正確的網址
const site = "https://example.test/";
test("行事曆只包含會響的提醒，從下一次開始每週重複", () => {
  const text = remindersCalendar(
    [
      { ...reminder, days: ["fri", "mon"] },
      { ...reminder, id: "off", isNotify: false },
      { ...reminder, id: "none", days: [] },
    ],
    friday(19),
    site,
    "phone",
  )!;
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(text).toContain("\r\nDTSTART:20261228T180000\r\n");
  expect(text).toContain("\r\nURL:https://example.test/?openCeremony=true\r\n");
  expect(text).toContain("\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,FR\r\n");
  expect(text).toContain("\r\nUID:offwork-phone-1@example.test\r\n");
  expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
  expect(remindersCalendar([], friday(9), site, "phone")).toBeNull();
});
test("行事曆每行不超過 75 位元組，匯入的代號不能插入新的一行", () => {
  const text = remindersCalendar(
    [{ ...reminder, id: "x\r\nBEGIN:VALARM" + "長".repeat(60) }],
    friday(9),
    site,
    "phone",
  )!;
  for (const line of text.split("\r\n"))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(text.match(/^BEGIN:VALARM/gm)).toHaveLength(1);
});
