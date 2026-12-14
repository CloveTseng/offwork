import { addDays, toDateParam, fromDateParam } from "./practiceRecords";
export const feelings = ["很低落", "有點煩", "還好", "放鬆", "很開心"];
export const qualities = ["沒睡好", "有點累", "普通", "睡得好", "睡飽了"];
export const moodTags = [
  "工作",
  "同事",
  "家人",
  "朋友",
  "通勤",
  "獨處",
  "焦慮",
  "疲累",
  "期待",
  "感謝",
  "充實",
  "自在",
];
export interface JournalEntry {
  id: string;
  kind: "sleep" | "mood";
  date: string;
  time: string;
  score: number;
  tags: string[];
  note: string;
  bed?: string;
}
export const clockText = (date: Date) => date.toTimeString().slice(0, 5);
export function durationText(min: number) {
  const h = Math.floor(min / 60),
    m = min % 60;
  return (
    [h ? h + " 小時" : "", m ? m + " 分" : ""].filter(Boolean).join(" ") ||
    "0 分"
  );
}
export function elapsedText(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
const validTime = (time: unknown) =>
  typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export function validEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== "object") return false;
  const r = value as JournalEntry;
  return (
    typeof r.id === "string" &&
    !!r.id &&
    !!fromDateParam(r.date) &&
    validTime(r.time) &&
    (r.kind === "mood" ||
      (r.kind === "sleep" && validTime(r.bed) && r.bed !== r.time)) &&
    Number.isInteger(r.score) &&
    r.score >= 1 &&
    r.score <= 5 &&
    typeof r.note === "string" &&
    r.note.length <= 300 &&
    Array.isArray(r.tags) &&
    r.tags.length <= 5 &&
    r.tags.every(
      (t) => typeof t === "string" && t.trim().length > 0 && t.length <= 10,
    ) &&
    new Set(r.tags).size === r.tags.length
  );
}
// 睡眠以醒來那天歸檔。入睡時間較晚代表前一晚，計算時用本地日期處理跨月與夏令時間。
export function journalRange(r: JournalEntry) {
  const day = fromDateParam(r.date)!;
  const overnight = !!r.bed && r.bed > r.time;
  const startDate = overnight ? toDateParam(addDays(day, -1)) : r.date;
  const start = new Date(startDate + "T" + (r.bed || r.time));
  const end = new Date(r.date + "T" + r.time);
  return {
    start,
    end,
    overnight,
    minutes: (end.getTime() - start.getTime()) / 60000,
  };
}
export function journalError(
  item: JournalEntry,
  list: JournalEntry[],
  now = Date.now(),
) {
  if (!item.score)
    return item.kind === "mood"
      ? "先選一個最接近的心情。"
      : "醒來時覺得睡得如何？";
  if (item.kind === "sleep" && item.bed === item.time)
    return "入睡和起床時間不能相同。";
  if (!validEntry(item)) return "請確認日期、時間和內容。";
  const { start, end, minutes } = journalRange(item);
  if (
    clockText(start) !== (item.bed || item.time) ||
    clockText(end) !== item.time
  )
    return "這個時間不存在，請重新選擇。";
  if (end.getTime() > now) return "不能記錄未來的時間。";
  if (item.kind === "sleep") {
    if (minutes <= 0) return "請確認入睡和起床時間。";
    if (
      list.some((r) => {
        if (r.kind !== "sleep" || r.id === item.id) return false;
        const other = journalRange(r);
        return start < other.end && end > other.start;
      })
    )
      return "和已有的睡眠紀錄重疊了，請調整時間。";
  }
  return "";
}
export function journalSummary(entries: JournalEntry[], date: string) {
  const day = entries
    .filter((r) => r.date === date)
    .sort((a, b) => b.time.localeCompare(a.time));
  const moods = day.filter((r) => r.kind === "mood"),
    sleep = day.filter((r) => r.kind === "sleep");
  const counts = new Map<string, number>();
  for (const r of moods)
    for (const word of new Set([feelings[r.score - 1]!, ...r.tags]))
      counts.set(word, (counts.get(word) ?? 0) + 1);
  return {
    moods,
    sleep,
    minutes: sleep.reduce((n, r) => n + journalRange(r).minutes, 0),
    keywords: [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([word, count]) => ({ word, count })),
  };
}
