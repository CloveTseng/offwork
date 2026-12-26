import { Capacitor } from "@capacitor/core";
import { canSendNotifications, type NativePlatform } from "./notifications";

/**
 * App 能不能送通知。ask 為 true 時，還沒決定過的人會看到詢問視窗。
 * 網頁版不會載入通知外掛
 */
export async function nativePermission(ask: boolean) {
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const platform = Capacitor.getPlatform() as NativePlatform;
  return canSendNotifications(LocalNotifications, platform, ask);
}
