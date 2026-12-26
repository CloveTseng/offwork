import type { Router } from "vue-router";
import { deviceStore } from "./storage";
/** 順序和 Date.getDay() 相同 */
export const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const WORKDAYS = WEEKDAYS.slice(1, 6);
export interface Reminder {
  id: string;
  type: "下班儀式" | "睡眠";
  hour: number;
  min: number;
  isMorning: boolean;
  days: string[];
  isNotify: boolean;
}

/** 通知和行事曆共用的文字，以及點下去要開的頁面 */
export const REMINDER_CONTENT = {
  下班儀式: {
    title: "下班了，也讓腦袋收工吧！",
    body: "留幾分鐘給自己，挑個喜歡的下班儀式。",
    screen: "ceremony",
  },
  睡眠: {
    title: "準備睡了嗎？",
    body: "記下今天開始休息的時間。",
    screen: "sleep",
  },
} as const satisfies Record<Reminder["type"], object>;

/** 點通知後要開的頁面；不認得的內容回傳 null */
export function reminderPath(screen: unknown) {
  if (screen === "sleep") return "/sleep";
  return screen === "ceremony" ? "/?openCeremony=true" : null;
}

/**
 * 點通知後開啟頁面。呼吸練習頁一打開就會倒數，
 * 留在瀏覽紀錄裡的話，之後按返回會自己開始新的練習。
 */
export function openReminder(router: Router, path: string) {
  const isBreathing = router.currentRoute.value.path.endsWith("/breathing");
  return isBreathing ? router.replace(path) : router.push(path);
}

/** 12 小時制的設定換成 0～23 點 */
export function reminderHour({
  hour,
  isMorning,
}: Pick<Reminder, "hour" | "isMorning">) {
  return (hour % 12) + (isMorning ? 0 : 12);
}

/** 例如「下午 06:00」。12 小時制沒有 0 點，0 代表 12 點 */
export function reminderTimeText({ hour, min, isMorning }: Reminder) {
  const [h, m] = [hour || 12, min].map((n) => String(n).padStart(2, "0"));
  return `${isMorning ? "上午" : "下午"} ${h}:${m}`;
}

/** after 之後（不含）下一次響的時間；沒開啟或沒選星期時為 null */
export function nextOccurrence(reminder: Reminder, after: Date) {
  if (!reminder.isNotify) return null;
  for (let days = 0; days <= 7; days++) {
    const at = new Date(
      after.getFullYear(),
      after.getMonth(),
      after.getDate() + days,
      reminderHour(reminder),
      reminder.min,
    );
    if (at > after && reminder.days.includes(WEEKDAYS[at.getDay()]!)) return at;
  }
  return null;
}

/** 最快會響的那一筆 */
export function nextReminder(reminders: Reminder[], after: Date) {
  return reminders
    .flatMap((reminder) => {
      const at = nextOccurrence(reminder, after);
      return at ? { reminder, at } : [];
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())[0];
}

function isReminder(item: unknown): item is Reminder {
  if (!item || typeof item !== "object") return false;
  const r = item as Partial<Reminder>;
  return (
    typeof r.id === "string" &&
    r.id.length > 0 &&
    (r.type === "下班儀式" || r.type === "睡眠") &&
    typeof r.hour === "number" &&
    Number.isInteger(r.hour) &&
    r.hour >= 0 &&
    r.hour < 12 &&
    typeof r.min === "number" &&
    Number.isInteger(r.min) &&
    r.min >= 0 &&
    r.min < 60 &&
    typeof r.isMorning === "boolean" &&
    typeof r.isNotify === "boolean" &&
    Array.isArray(r.days) &&
    r.days.every((day) => WEEKDAYS.includes(day)) &&
    new Set(r.days).size === r.days.length
  );
}

export function parseReminders(saved: unknown): Reminder[] | null {
  return Array.isArray(saved) &&
    saved.every(isReminder) &&
    new Set(saved.map((r) => r.id)).size === saved.length
    ? saved
    : null;
}

export function readReminders(): Reminder[] {
  const saved = parseReminders(deviceStore.readJson("reminders"));
  if (saved) return saved;
  return [
    {
      id: "1",
      type: "下班儀式",
      hour: 6,
      min: 0,
      isMorning: false,
      days: [...WORKDAYS],
      isNotify: false,
    },
    {
      id: "2",
      type: "睡眠",
      hour: 11,
      min: 0,
      isMorning: false,
      days: WEEKDAYS.slice(3, 6),
      isNotify: false,
    },
  ];
}

export function saveReminders(items: Reminder[]) {
  deviceStore.save("reminders", JSON.stringify(items));
  announceReminders();
}

/** 提醒有變動時通知 App 重新排程 */
export function announceReminders() {
  if (typeof window !== "undefined" && window.dispatchEvent)
    window.dispatchEvent(new Event("offwork:reminders"));
}
