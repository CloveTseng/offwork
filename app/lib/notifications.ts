import type { Reminder } from "../utils/reminders";
import type {
  LocalNotificationSchema,
  LocalNotificationsPlugin,
  Weekday,
} from "@capacitor/local-notifications";
const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export function planNotifications(
  items: Reminder[],
): LocalNotificationSchema[] {
  const result: LocalNotificationSchema[] = [];
  for (const item of items) {
    if (!item.isNotify) continue;
    const sleep = item.type === "睡眠";
    for (const day of item.days) {
      const weekday = days.indexOf(day) + 1;
      if (!weekday) continue;
      result.push({
        id: 10000 + result.length,
        title: sleep ? "準備睡了嗎？" : "下班了，也讓腦袋收工吧！",
        body: sleep
          ? "記下今天開始休息的時間。"
          : "留幾分鐘給自己，挑個喜歡的下班儀式。",
        extra: { screen: sleep ? "sleep" : "ceremony" },
        // iOS 沒給 sound 就不會出聲；找不到這個檔名時兩個平台都會用系統預設音
        sound: "default",
        isExactNotification: false,
        schedule: {
          // Android 螢幕關著時也喚醒手機送出，時間仍由系統決定，不需要精準鬧鐘權限。
          // 外掛 8.3.1 只有每次重新排程後的第一次會喚醒；之後每週重複的那幾次，
          // 要等使用者開過 App 才會再喚醒（上游已在 main 修正，等 8.x 版）
          allowWhileIdle: true,
          on: {
            weekday: weekday as Weekday,
            hour: (item.hour % 12) + (item.isMorning ? 0 : 12),
            minute: item.min,
            second: 0,
          },
        },
      });
    }
  }
  return result;
}
type Api = Pick<
  LocalNotificationsPlugin,
  "cancelAll" | "schedule" | "checkPermissions" | "areEnabled"
>;
export function notificationSync(api: Api, report: (message: string) => void) {
  let queue = Promise.resolve();
  return (items: Reminder[]) => {
    const notifications = planNotifications(items);
    const missing = items.some((r) => r.isNotify && !r.days.length);
    queue = queue
      .then(async () => {
        await api.cancelAll();
        if (notifications.length) {
          if (
            (await api.checkPermissions()).display !== "granted" ||
            !(await api.areEnabled()).value
          ) {
            report("通知權限已關閉，請到系統設定允許 OFFWORK 傳送通知。");
            return;
          }
          await api.schedule({ notifications });
        }
        report(
          missing
            ? "部分提醒還沒選星期，選好後才會排程。"
            : notifications.length
              ? "已排程，省電模式可能讓通知稍晚送達。"
              : "開啟提醒後，請選擇要通知的星期。",
        );
      })
      .catch(() => report("通知排程失敗，請重新開啟 App 再試一次。"));
    return queue;
  };
}
