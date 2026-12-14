import { test, expect } from "@playwright/test";
for (const platform of ["ios", "android"]) {
  test(
    platform + " 模擬原生橋接，載入 SQLite 設定並依使用者授權啟用、停用提醒",
    async ({ page }) => {
      await page.addInitScript((os) => {
        const listeners: Record<string, Function> = {};
        const methods = [
          "checkConnectionsConsistency",
          "createConnection",
          "open",
          "query",
          "execute",
          "executeSet",
          "run",
          "cancelAll",
          "schedule",
          "checkPermissions",
          "requestPermissions",
          "areEnabled",
        ].map((name) => ({ name, rtype: "promise" }));
        const bridge = {
          PluginHeaders: ["CapacitorSQLite", "LocalNotifications", "App"].map(
            (name) => ({
              name,
              methods: [...methods, { name: "addListener", rtype: "callback" }],
            }),
          ),
          nativeCallback: (_p: string, _m: string, o: any, cb: Function) => {
            listeners[o.eventName] = cb;
            return "1";
          },
          nativePromise: async (_p: string, m: string, o: any) => {
            if (m === "executeSet")
              sessionStorage.setItem("journalSQL", JSON.stringify(o.set));
            if (m === "query" && o.statement.includes("journal_entries"))
              return { values: [] };
            if (m === "query")
              return {
                values: [{ name: "breathingTargetMinutes", content: "10" }],
              };
            if (m === "run")
              sessionStorage.setItem("sqlWrite", JSON.stringify(o.values));
            if (m === "schedule")
              sessionStorage.setItem(
                "scheduled",
                String(o.notifications.length),
              );
            if (m === "cancelAll") sessionStorage.setItem("scheduled", "0");
            return {
              display: "granted",
              value: true,
              result: true,
              changes: { changes: 1 },
            };
          },
        };
        Object.assign(window, {
          ...(os === "ios"
            ? { webkit: { messageHandlers: { bridge: {} } } }
            : { androidBridge: {} }),
          Capacitor: bridge,
          fireSleep: () =>
            listeners.localNotificationActionPerformed!({
              notification: { extra: { screen: "sleep" } },
            }),
        });
      }, platform);
      await page.goto("/mood");
      await page.getByRole("button", { name: "＋ 新增心情紀錄" }).click();
      await page.getByRole("button", { name: "很開心", exact: true }).click();
      await page.getByRole("button", { name: "儲存紀錄" }).click();
      await expect
        .poll(() => page.evaluate(() => sessionStorage.getItem("journalSQL")))
        .toContain("INSERT OR REPLACE INTO journal_entries");
      await page.goto("/my/target/breath");
      await expect(
        page.getByRole("button", { name: /呼吸進行時長/ }),
      ).toContainText("10");
      await page.goto("/my/notify");
      await page.getByRole("switch").first().click();
      await page.getByText("啟用", { exact: true }).click();
      await expect(page.getByText(/已排程/)).toBeVisible();
      expect(
        await page.evaluate(() => sessionStorage.getItem("scheduled")),
      ).toBe("5");
      await expect
        .poll(() => page.evaluate(() => sessionStorage.getItem("sqlWrite")))
        .toContain("reminders");
      await page.getByRole("switch").first().click();
      await expect
        .poll(() => page.evaluate(() => sessionStorage.getItem("scheduled")))
        .toBe("0");
      await page.evaluate(() => Reflect.get(window, "fireSleep")());
      await expect(page).toHaveURL(/\/sleep$/);
    },
  );
}
