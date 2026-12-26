import { Capacitor } from "@capacitor/core";
export default defineNuxtPlugin(async (nuxt) => {
  const platform = Capacitor.getPlatform();
  if (platform !== "android" && platform !== "ios") return;
  document.documentElement.classList.add("offwork-native");
  const status = useState("notificationStatus", () => "");
  const router = useRouter();
  const [
    { openNativeStore },
    { LocalNotifications },
    { App },
    { notificationSync },
  ] = await Promise.all([
    import("~/lib/nativeStore"),
    import("@capacitor/local-notifications"),
    import("@capacitor/app"),
    import("~/lib/notifications"),
  ]);
  try {
    await openNativeStore();
  } catch {
    // 避免在無法開啟原始資料庫時以空資料覆寫紀錄。
    throw createError({
      fatal: true,
      statusCode: 503,
      statusMessage: "Storage unavailable",
      message: "無法開啟本機資料庫，請重新啟動 OFFWORK。",
    });
  }
  const sync = notificationSync(LocalNotifications, platform, (message) => {
    status.value = message;
  });
  const refresh = () => {
    void sync(readReminders());
  };
  window.addEventListener("offwork:reminders", refresh);
  const mounted = new Promise<void>((resolve) =>
    nuxt.hook("app:mounted", () => {
      resolve();
    }),
  );
  await LocalNotifications.addListener(
    "localNotificationActionPerformed",
    ({ notification }) => {
      const path = reminderPath(notification.extra?.screen);
      if (path) void mounted.then(() => openReminder(router, path));
    },
  );
  await App.addListener("resume", refresh);
  if (platform === "android")
    await App.addListener("backButton", ({ canGoBack }) => {
      if (document.querySelector('[role="dialog"]'))
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      // 在首頁就離開 App，不要一頁一頁退回之前看過的頁面
      else if (router.currentRoute.value.path === "/") void App.minimizeApp();
      else if (canGoBack) router.back();
      else void router.replace("/");
    });
  nuxt.hook("app:mounted", refresh);
});
