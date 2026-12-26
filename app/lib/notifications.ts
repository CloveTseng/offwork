import {
  REMINDER_CONTENT,
  WEEKDAYS,
  reminderHour,
  type Reminder,
} from "../utils/reminders";
import { deviceStore } from "../utils/storage";
import type {
  LocalNotificationSchema,
  LocalNotificationsPlugin,
  Weekday,
} from "@capacitor/local-notifications";
export type NativePlatform = "ios" | "android";
/** iPhone 每個 App 最多排這麼多則，超過的會直接被系統丟掉 */
const IOS_LIMIT = 64;

export function planNotifications(
  items: Reminder[],
  platform: NativePlatform,
): LocalNotificationSchema[] {
  const result: LocalNotificationSchema[] = [];
  const slots = new Set<string>();
  for (const item of items) {
    if (!item.isNotify) continue;
    const { title, body, screen } = REMINDER_CONTENT[item.type];
    // 每天都響的在 iPhone 上合併成一則，省下名額
    const isDaily = platform === "ios" && item.days.length === WEEKDAYS.length;
    for (const day of isDaily ? [undefined] : item.days) {
      const weekday = day && ((WEEKDAYS.indexOf(day) + 1) as Weekday);
      // 設定完全相同的提醒只響一次
      const slot = [item.type, weekday, reminderHour(item), item.min].join();
      if (slots.has(slot)) continue;
      slots.add(slot);
      result.push({
        id: 10000 + result.length,
        title,
        body,
        extra: { screen },
        // iOS 沒給 sound 就不會出聲；找不到這個檔名時兩個平台都會用系統預設音
        sound: "default",
        isExactNotification: false,
        schedule: {
          // Android 螢幕關著時也喚醒手機送出，時間仍由系統決定，不需要精準鬧鐘權限。
          // 每週重複的那幾次要外掛 8.3.2 以上才會喚醒
          allowWhileIdle: true,
          on: {
            ...(weekday && { weekday }),
            hour: reminderHour(item),
            minute: item.min,
            second: 0,
          },
        },
      });
    }
  }
  return result;
}
type PermissionApi = Pick<
  LocalNotificationsPlugin,
  "checkPermissions" | "requestPermissions" | "areEnabled"
>;
/** 能不能送通知。ask 為 true 時，還沒決定過的人會看到系統的詢問視窗 */
export async function canSendNotifications(
  api: PermissionApi,
  platform: NativePlatform,
  ask = false,
) {
  const { display } = await (ask
    ? api.requestPermissions()
    : api.checkPermissions());
  if (display !== "granted") return false;
  // iPhone 的 areEnabled 看的是「通知中心」那一個開關，關掉它橫幅照樣會出現
  return platform === "ios" || (await api.areEnabled()).value;
}

const SCHEDULED_KEY = "scheduledReminders";
/** Android 會把提醒延後一點送出，這段時間內可能還沒響 */
const DELIVERY_MS = 60 * 60_000;
/** 這則通知是不是剛過時間，可能還沒送出 */
function isDelivering({ schedule }: LocalNotificationSchema, now = new Date()) {
  const { weekday, hour = 0, minute = 0 } = schedule?.on ?? {};
  const due = new Date(now);
  due.setHours(hour, minute, 0, 0);
  // 剛過午夜時，可能是昨天深夜的那一則
  if (due > now) due.setDate(due.getDate() - 1);
  return (
    weekday === due.getDay() + 1 && now.getTime() - due.getTime() < DELIVERY_MS
  );
}

type Api = PermissionApi &
  Pick<LocalNotificationsPlugin, "cancelAll" | "schedule">;
export function notificationSync(
  api: Api,
  platform: NativePlatform,
  report: (message: string) => void,
) {
  let queue = Promise.resolve();
  return (items: Reminder[]) => {
    const plan = planNotifications(items, platform);
    const notifications = platform === "ios" ? plan.slice(0, IOS_LIMIT) : plan;
    const missing = items.some((r) => r.isNotify && !r.days.length);
    queue = queue
      .then(async () => {
        const isAllowed =
          !notifications.length || (await canSendNotifications(api, platform));
        // 換時區後要重新排程，才會在當地的時間響
        const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
        const scheduled =
          isAllowed && notifications.length
            ? JSON.stringify([timeZone, notifications])
            : null;
        // 剛過提醒時間就打開 App 時，重新排程會取消還沒送出的那一則，所以先留著不動。
        // 其他的照常重排：App 被強制停止後，系統會把排好的提醒全部清掉
        const isUnchanged =
          platform === "android" &&
          scheduled !== null &&
          deviceStore.read(SCHEDULED_KEY) === scheduled;
        const waiting = isUnchanged
          ? notifications.filter((n) => isDelivering(n))
          : [];
        if (!waiting.length) {
          // 先清掉記錄：排到一半失敗的話，下次打開才會重排
          deviceStore.save(SCHEDULED_KEY, null);
          await api.cancelAll();
        }
        const rest = notifications.filter((n) => !waiting.includes(n));
        if (scheduled && rest.length)
          await api.schedule({ notifications: rest });
        deviceStore.save(SCHEDULED_KEY, scheduled);
        if (!isAllowed)
          report("通知權限已關閉，請到系統設定允許 OFFWORK 傳送通知。");
        else if (missing) report("部分提醒還沒選星期，選好後才會排程。");
        else if (plan.length > notifications.length)
          report("提醒太多，超過 iPhone 的上限，部分不會響。請刪除一些提醒。");
        else if (notifications.length)
          report("已排程，省電模式可能讓通知稍晚送達。");
        else report("開啟提醒後，請選擇要通知的星期。");
      })
      .catch(() => report("通知排程失敗，請重新開啟 App 再試一次。"));
    return queue;
  };
}
