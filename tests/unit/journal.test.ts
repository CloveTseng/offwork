import { test, expect } from "vitest";
import {
  journalError,
  journalSummary,
  validEntry,
  journalRange,
  elapsedText,
  type JournalEntry,
} from "../../app/utils/journal";
import { meditationDay } from "../../app/utils/meditation";
import {
  summarizeDay,
  type PracticeRecord,
} from "../../app/utils/practiceRecords";
const sleep: JournalEntry = {
  kind: "sleep",
  id: "one",
  date: "2024-03-01",
  time: "07:15",
  bed: "23:00",
  score: 4,
  note: "",
  tags: [],
};
const mood: JournalEntry = {
  kind: "mood",
  id: "two",
  date: sleep.date,
  time: "19:00",
  score: 4,
  tags: ["公園"],
  note: "走走",
};
test("跨閏日的睡眠按起床日歸檔，午睡另外加總", () => {
  const nap = { ...sleep, id: "nap", time: "14:00", bed: "13:30" };
  expect(journalRange(sleep).start.getDate()).toBe(29);
  expect(journalRange(sleep).minutes).toBe(495);
  expect(journalSummary([sleep, nap], sleep.date).minutes).toBe(525);
  expect(journalSummary([sleep], "2024-02-29").minutes).toBe(0);
});
test("檢查跨日重疊，允許相鄰、編輯同一筆", () => {
  const other = { ...sleep, id: "next", date: "2024-02-29", bed: "22:00" };
  expect(journalError({ ...other, time: "23:30" }, [sleep])).toContain("重疊");
  expect(journalError({ ...other, time: "23:00" }, [sleep])).toBe("");
  expect(journalError(sleep, [sleep])).toBe("");
  expect(journalError({ ...sleep, time: "23:00" }, [])).toContain("相同");
});
test("拒絕未來、日期無效和錯誤格式", () => {
  expect(journalError(mood, [], new Date(2024, 2, 1, 18).getTime())).toContain(
    "未來",
  );
  for (const entry of [
    null,
    { ...sleep, bed: "24:00" },
    { ...mood, date: "2024-02-30" },
    { ...mood, score: 6 },
    { ...mood, note: "字".repeat(301) },
    { ...mood, tags: ["a", "a"] },
  ])
    expect(validEntry(entry)).toBe(false);
});
test("心情依時間排序，關鍵字依次數排列，筆記不進入關鍵字", () => {
  const day = journalSummary(
    [mood, sleep, { ...mood, id: "late", time: "22:00", score: 1 }],
    sleep.date,
  );
  expect(day.moods.map((r) => r.id)).toEqual(["late", "two"]);
  expect(day.keywords[0]).toEqual({ word: "公園", count: 2 });
  expect(day.keywords).toHaveLength(3);
});
test("冥想統計排除其他練習與其他日期", () => {
  const date = new Date(2025, 0, 1);
  const m: PracticeRecord = {
    type: "meditation",
    startedAt: date.getTime(),
    seconds: 61,
  };
  const { sessions, seconds } = meditationDay(
    [
      m,
      { ...m, seconds: 59 },
      { ...m, type: "yelling" },
      { ...m, startedAt: m.startedAt - 1 },
    ],
    date,
  );
  expect(sessions).toHaveLength(2);
  expect(elapsedText(seconds)).toBe("02:00");
  expect(summarizeDay([m], date)).toEqual({
    hasPractice: true,
    breathingSeconds: 0,
    yellingCount: 0,
    yellingPeakDb: null,
  });
});
