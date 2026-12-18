import { deviceStore } from "./storage";

// 「我的 → 目標 → 睡眠時長」。存在 localStorage，只能在瀏覽器端（onMounted 之後）讀寫。

export interface SleepTarget {
  hours: number;
  minutes: number;
}

export const DEFAULT_SLEEP_TARGET: SleepTarget = { hours: 8, minutes: 0 };

const STORAGE_KEY = "sleepTarget";

const isInRange = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

export function parseSleepTarget(saved: unknown): SleepTarget | null {
  if (
    saved &&
    typeof saved === "object" &&
    "hours" in saved &&
    "minutes" in saved &&
    isInRange(saved.hours, 23) &&
    isInRange(saved.minutes, 59)
  ) {
    return { hours: saved.hours, minutes: saved.minutes };
  }
  return null;
}

// 瀏覽器封鎖儲存空間或資料不合法時，退回預設值
export function readSleepTarget() {
  return (
    parseSleepTarget(deviceStore.readJson(STORAGE_KEY)) ?? DEFAULT_SLEEP_TARGET
  );
}

export function saveSleepTarget(target: SleepTarget) {
  deviceStore.save(STORAGE_KEY, JSON.stringify(target));
}

/** 換算成小時（取到小數一位），例如 7 時 30 分 → 7.5 */
export function sleepTargetInHours(target: SleepTarget) {
  return Math.round((target.hours + target.minutes / 60) * 10) / 10;
}
