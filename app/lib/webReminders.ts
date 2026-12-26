import {
  REMINDER_CONTENT,
  nextOccurrence,
  nextReminder,
  reminderPath,
  type Reminder,
} from "../utils/reminders";
import { deviceStore } from "../utils/storage";

/** 電腦睡眠或分頁被瀏覽器暫停後醒來，晚了超過這個時間就不補送 */
const MAX_LATE_MS = 15 * 60_000;
/** 最久多久檢查一次。計時器在電腦睡眠時會停住，使用者也可能改系統時間 */
const MAX_WAIT_MS = 30_000;

/**
 * 網頁開著時，時間到就呼叫 fire。提醒有變動時要再呼叫一次回傳的函式。
 * 每次檢查都重讀提醒，別的分頁剛關掉的才不會再響。
 */
export function watchReminders(
  read: () => Reminder[],
  fire: (reminder: Reminder, at: Date) => void,
) {
  let timer: ReturnType<typeof setTimeout>;
  let checked = new Date();
  function schedule() {
    clearTimeout(timer);
    const next = nextReminder(read(), checked);
    if (!next) return;
    const wait = next.at.getTime() - Date.now();
    timer = setTimeout(check, Math.min(Math.max(wait, 0), MAX_WAIT_MS));
  }
  function check() {
    const now = new Date();
    const from = new Date(
      Math.max(checked.getTime(), now.getTime() - MAX_LATE_MS),
    );
    checked = now;
    for (const reminder of read()) {
      const at = nextOccurrence(reminder, from);
      if (at && at <= now) fire(reminder, at);
    }
    schedule();
  }
  /** 剛改過的提醒從現在起算，不會補送今天已經過去的時間 */
  function refresh() {
    checked = new Date();
    schedule();
  }
  refresh();
  return refresh;
}

/**
 * 這個瀏覽器能不能由網頁直接跳通知。手機瀏覽器有的沒有 Notification，
 * 有的有卻不允許網頁自己建立，所以一律當作不行。
 */
export function canNotify() {
  return (
    "Notification" in window &&
    !/Android|iPhone|iPad/i.test(navigator.userAgent)
  );
}

/**
 * 同一次提醒只跳一則。背景分頁的計時器會慢一點，
 * 別的分頁跳過、使用者也關掉了，就不要再跳一次。
 */
const SHOWN_KEY = "shownReminders";
function markShown(tag: string) {
  const saved = deviceStore.readJson(SHOWN_KEY);
  const shown: unknown[] = Array.isArray(saved) ? saved : [];
  if (shown.includes(tag)) return false;
  deviceStore.save(SHOWN_KEY, JSON.stringify([...shown, tag].slice(-20)));
  return true;
}

export function showReminder(
  { id, type }: Reminder,
  at: Date,
  open: (path: string) => void,
) {
  if (!canNotify() || Notification.permission !== "granted") return;
  const { title, body, screen } = REMINDER_CONTENT[type];
  const tag = `offwork-${id}-${at.getTime()}`;
  if (!markShown(tag)) return;
  try {
    const notification = new Notification(title, {
      body,
      icon: "/images/home/normal-circle.webp",
      // 兩個分頁剛好同時跳的時候，由瀏覽器合併成一則
      tag,
    });
    notification.onclick = () => {
      window.focus();
      open(reminderPath(screen)!);
      notification.close();
    };
  } catch {
    // 少數瀏覽器有 Notification 但不能這樣用，通知頁已說明可以改用行事曆
  }
}
