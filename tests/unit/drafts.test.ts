import { expect, test } from "vitest";
import { parseDrafts, writtenDrafts } from "../../app/utils/journalDrafts";
import type { JournalEntry } from "../../app/utils/journal";

const item: JournalEntry = {
  kind: "mood",
  id: "a",
  date: "2026-12-26",
  time: "10:00",
  score: 0,
  tags: [],
  note: "",
};
const draft = {
  item,
  customTag: "",
  original: JSON.stringify(item),
  editing: false,
  bedtime: null,
};

test("只留下改過的草稿，打到一半的關鍵字也算", () => {
  const drafts = {
    untouched: draft,
    note: { ...draft, item: { ...item, note: "好累" } },
    tag: { ...draft, customTag: "加班" },
  };
  expect(Object.keys(writtenDrafts(drafts))).toEqual(["note", "tag"]);
});
test("讀回草稿時略過格式不對的", () => {
  const saved = {
    ok: draft,
    sleep: { ...draft, item: { ...item, kind: "sleep" } },
    tags: { ...draft, item: { ...item, tags: "加班" } },
    empty: null,
  };
  expect(parseDrafts(saved, "mood")).toEqual({ ok: draft });
  expect(parseDrafts("x", "mood")).toEqual({});
  // 睡眠一定要有入睡時間
  expect(parseDrafts({ sleep: saved.sleep }, "sleep")).toEqual({});
});
