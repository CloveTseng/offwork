import { Capacitor } from "@capacitor/core";
import { showReminder, watchReminders } from "~/lib/webReminders";

// 網頁版：開著的時候由這裡跳通知。App 由系統排程，見 native.client.ts
export default defineNuxtPlugin(() => {
  if (Capacitor.isNativePlatform()) return;
  const router = useRouter();
  const refresh = watchReminders(readReminders, (reminder, at) =>
    showReminder(reminder, at, (path) => void openReminder(router, path)),
  );
  window.addEventListener("offwork:reminders", refresh);
  window.addEventListener("storage", (event) => {
    if (event.key === "reminders" || event.key === null) refresh();
  });
});
