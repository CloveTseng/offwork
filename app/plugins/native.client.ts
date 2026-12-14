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
  const sync = notificationSync(LocalNotifications, (message) => {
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
      const screen = notification.extra?.screen;
      if (screen === "sleep" || screen === "ceremony")
        void mounted.then(() => {
          void router.push(
            screen === "sleep" ? "/sleep" : "/?openCeremony=true",
          );
        });
    },
  );
  await App.addListener("resume", refresh);
  if (platform === "android")
    await App.addListener("backButton", ({ canGoBack }) => {
      if (document.querySelector('[role="dialog"]'))
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      else if (canGoBack) router.back();
      else if (router.currentRoute.value.path !== "/") void router.replace("/");
      else void App.minimizeApp();
    });
  nuxt.hook("app:mounted", refresh);
});
