import {
  REMINDER_CONTENT,
  WEEKDAYS,
  nextOccurrence,
  reminderHour,
  reminderPath,
  type Reminder,
} from "./reminders";

const pad = (value: number) => String(value).padStart(2, "0");
const dateText = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const utcTime = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");

/** 行事曆格式規定一行最多 75 個位元組，超過要折行並在下一行開頭空一格 */
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

/**
 * 把開啟中的提醒轉成每週重複的行事曆檔（.ics）；沒有會響的提醒時回傳 null。
 * 內建提醒的代號在每台裝置都一樣，要加上 deviceId，不同裝置匯出的才不會互相蓋掉。
 */
export function remindersCalendar(
  reminders: Reminder[],
  now: Date,
  siteUrl: string,
  deviceId: string,
) {
  const events = reminders.flatMap((reminder) => {
    const start = nextOccurrence(reminder, now);
    if (!start) return [];
    const { title, body, screen } = REMINDER_CONTENT[reminder.type];
    const days = WEEKDAYS.filter((day) => reminder.days.includes(day));
    // 代號可能來自匯入的備份，只留安全的字元。同一筆重新加入時，行事曆才認得是更新
    const id = reminder.id.replace(/[^\w-]/g, (c) =>
      c.charCodeAt(0).toString(16),
    );
    return [
      "BEGIN:VEVENT",
      `UID:offwork-${deviceId}-${id}@${new URL(siteUrl).hostname}`,
      `DTSTAMP:${utcTime(now)}`,
      // 不帶時區：人到哪裡，都在當地的這個時間響。時間取自設定而不是 start，
      // 遇到日光節約時間跳過的時段，start 會晚一小時
      `DTSTART:${dateText(start)}T${pad(reminderHour(reminder))}${pad(reminder.min)}00`,
      "DURATION:PT5M",
      `RRULE:FREQ=WEEKLY;BYDAY=${days.map((day) => day.slice(0, 2).toUpperCase()).join(",")}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${body}`,
      `URL:${new URL(reminderPath(screen)!, siteUrl).href}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      "TRIGGER:PT0S",
      "END:VALARM",
      "END:VEVENT",
    ];
  });
  if (!events.length) return null;
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//OFFWORK//Reminders//ZH-TW",
      "CALSCALE:GREGORIAN",
      ...events,
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
