import { test, expect } from "@playwright/test";
test("可從我的開啟隱私權政策與使用說明", async ({ page }) => {
  await page.goto("/my");
  await page.locator('a[href="/privacy"]').click();
  await expect(page.getByText("麥克風和通知")).toBeVisible();
  await page.getByText(/使用說明與支援/).click();
  await expect(page.getByText(/為什麼沒有收到提醒/)).toBeVisible();
  await expect(page.locator('a[href="/privacy"]')).toBeVisible();
  await expect(page.locator('a[href="mailto:"]')).toHaveCount(0);
});
