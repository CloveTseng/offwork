import { deviceStore } from "./storage";
const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export interface Reminder {
  id: string;
  type: "下班儀式" | "睡眠";
  hour: number;
  min: number;
  isMorning: boolean;
  days: string[];
  isNotify: boolean;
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
    r.days.every((day) => weekdays.includes(day)) &&
    new Set(r.days).size === r.days.length
  );
}

export function readReminders(): Reminder[] {
  const saved = deviceStore.readJson("reminders");
  if (
    Array.isArray(saved) &&
    saved.every(isReminder) &&
    new Set(saved.map((r) => r.id)).size === saved.length
  )
    return saved;
  return [
    {
      id: "1",
      type: "下班儀式",
      hour: 6,
      min: 0,
      isMorning: false,
      days: weekdays.slice(1, 6),
      isNotify: false,
    },
    {
      id: "2",
      type: "睡眠",
      hour: 11,
      min: 0,
      isMorning: false,
      days: weekdays.slice(3, 6),
      isNotify: false,
    },
  ];
}

export function saveReminders(items: Reminder[]) {
  deviceStore.save("reminders", JSON.stringify(items));
  if (typeof window !== "undefined" && window.dispatchEvent)
    window.dispatchEvent(new Event("offwork:reminders"));
}
