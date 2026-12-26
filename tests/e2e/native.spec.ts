import { expect, setHidden, test } from "./test";
import { mockNative } from "./mockNative";
for (const platform of ["ios", "android"]) {
  test(
    platform + " 模擬原生橋接，載入 SQLite 設定並依使用者授權啟用、停用提醒",
    async ({ page }) => {
      await page.addInitScript(mockNative, platform);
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
        .toContain('["reminders",');
      await page.getByRole("switch").first().click();
      await expect
        .poll(() => page.evaluate(() => sessionStorage.getItem("scheduled")))
        .toBe("0");
      // 拒絕權限後 App 會重新排程一次，不能把原因蓋掉
      await page.evaluate(() => Reflect.set(window, "denyNotifications", true));
      await page.getByRole("switch").first().click();
      await page.getByText("啟用", { exact: true }).click();
      const denied = page.getByText("請先到系統設定允許 OFFWORK 傳送通知。");
      await expect(denied).toBeVisible();
      await page.evaluate(() =>
        window.dispatchEvent(new Event("offwork:reminders")),
      );
      await setHidden(page, false);
      await page.waitForTimeout(200);
      await expect(denied).toBeVisible();
      // 去系統設定允許後回來，提示就消失
      await page.evaluate(() =>
        Reflect.set(window, "denyNotifications", false),
      );
      await setHidden(page, false);
      await expect(denied).toHaveCount(0);
      await page.evaluate(() => Reflect.get(window, "fireSleep")());
      await expect(page).toHaveURL(/\/sleep$/);
    },
  );
}
