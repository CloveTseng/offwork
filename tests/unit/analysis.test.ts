import { expect, test } from "vitest";
import {
  formatViewLabel,
  getViewRange,
  shiftViewDate,
  summarizeYelling,
  toDateParam,
  upsertPracticeRecord,
  yellingCountLevel,
  YELLING_COUNT_STEPS,
  MAX_RECORDS,
  type AnalysisView,
  type PracticeRecord,
} from "../../app/utils/practiceRecords";

const yell = (startedAt: Date, peakDb?: number): PracticeRecord => ({
  type: "yelling",
  startedAt: startedAt.getTime(),
  seconds: 5,
  peakDb,
});

test.each<[AnalysisView, string, string, string]>([
  ["day", "2026-03-01", "2026-03-02", "03/01"],
  ["week", "2026-03-01", "2026-03-08", "03/01 - 03/07"],
  ["month", "2026-03-01", "2026-04-01", "2026/03"],
  ["year", "2025-04-01", "2026-04-01", "2025/04 - 2026/03"],
])("%s 檢視的起訖日期與文字", (view, start, end, label) => {
  const date = new Date(2026, 2, 1, 15);
  const range = getViewRange(view, date);
  expect([toDateParam(range.start), toDateParam(range.end)]).toEqual([
    start,
    end,
  ]);
  expect(formatViewLabel(view, date)).toBe(label);
});

test("往前一個月停在該月最後一天，往前一年遇到閏日退一天", () => {
  expect(toDateParam(shiftViewDate("month", new Date(2026, 2, 31), -1))).toBe(
    "2026-02-28",
  );
  expect(toDateParam(shiftViewDate("year", new Date(2028, 1, 29), -1))).toBe(
    "2027-02-28",
  );
});

test("統計包含範圍第一刻，不含下一段的第一刻，也不含其他練習", () => {
  const summary = summarizeYelling(
    [
      yell(new Date(2026, 2, 1), 70),
      yell(new Date(2026, 2, 7, 23, 59, 59), 90),
      yell(new Date(2026, 2, 8), 100),
      yell(new Date(2026, 1, 28, 23, 59, 59), 110),
      { ...yell(new Date(2026, 2, 3)), type: "breathing" },
    ],
    "week",
    new Date(2026, 2, 4),
  );
  expect(summary).toEqual({
    count: 2,
    peakDb: 90,
    index: 13,
    slots: [
      [0, 0, 1],
      [6, 23, 1],
    ],
  });
});

test.each(Object.entries(YELLING_COUNT_STEPS))(
  "%s 檢視的級距由小到大，沒有空隙",
  (view, [low, mid, high]) => {
    const level = (count: number) =>
      yellingCountLevel(view as AnalysisView, count);
    expect(low).toBe(1);
    expect(
      [0, low, mid - 1, mid, high - 1, high, high * 10].map(level),
    ).toEqual([0, 1, 1, 2, 2, 3, 3]);
  },
);

test("同一次練習再存一次會更新原本那筆，不會多一筆", () => {
  const first = yell(new Date(2026, 2, 1, 9));
  const second = yell(new Date(2026, 2, 1, 10));
  const list = upsertPracticeRecord([first, second], { ...first, seconds: 60 });
  expect(list.map((r) => r.seconds)).toEqual([60, 5]);
  // 時間相同但種類不同，是另一次練習
  expect(
    upsertPracticeRecord(list, { ...first, type: "meditation" }),
  ).toHaveLength(3);
  const full = Array.from({ length: MAX_RECORDS }, (_, i) =>
    yell(new Date(2020, 0, 1, 0, 0, i)),
  );
  const next = upsertPracticeRecord(full, second);
  expect(next).toHaveLength(MAX_RECORDS);
  expect(next.at(-1)).toBe(second);
});
