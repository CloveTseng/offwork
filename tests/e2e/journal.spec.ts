import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-14T20:00:00+08:00") });
});
test("心情能新增、編輯、回顧和刪除，統計不顯示私人筆記", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "記錄心情" }).click();
  await button(page, "＋ 新增心情紀錄").click();
  await button(page, "儲存紀錄").click();
  await expect(page.getByText(/先選一個/)).toBeVisible();
  await button(page, "很開心").click();
  await button(page, "工作").click();
  await page.getByLabel("自訂關鍵字").fill("散步");
  await page.locator("textarea").fill("繞著公園走");
  await button(page, "儲存紀錄").click();
  await expect(page.getByText("#散步")).toBeVisible();
  await page.reload();
  await expect(page.getByText("繞著公園走")).toBeVisible();
  await button(page, "編輯").click();
  await button(page, "放鬆").click();
  await button(page, "儲存紀錄").click();
  await expect(page.locator("article")).toContainText("放鬆");
  await page.goto("/my");
  await expect(page.getByText(/放鬆.*1 筆/)).toBeVisible();
  await page.goto("/analyze");
  await expect(page.getByText("散步", { exact: true })).toBeVisible();
  await expect(page.getByText("繞著公園走")).toHaveCount(0);
  await page.getByText("心情關鍵字").click();
  await button(page, "刪除").click();
  await button(page, "確認刪除").click();
  await page.reload();
  await expect(page.locator("article")).toHaveCount(0);
});
test("跨夜睡眠與午睡計入同日，重疊無法存檔", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "睡眠", exact: true }).click();
  async function log(bed: string, time: string) {
    await button(page, "＋ 新增睡眠紀錄").click();
    await page.getByLabel("入睡時間").fill(bed);
    await page.getByLabel("起床時間").fill(time);
    await button(page, "睡得好").click();
    await button(page, "儲存紀錄").click();
  }
  await log("23:30", "07:00");
  await expect(page.locator("article")).toContainText("7 小時 30 分");
  await log("06:30", "07:30");
  await expect(page.getByText(/重疊/)).toBeVisible();
  await button(page, "取消").click();
  await log("12:00", "12:30");
  await expect(page.locator("article")).toHaveCount(2);
  await page.reload();
  await expect(page.getByText(/目標.*已達標/)).toBeVisible();
  await page.goto("/analyze");
  await expect(page.locator('a[href^="/sleep"]')).toContainText("已達標");
  await page.getByText("睡眠", { exact: true }).click();
  await button(page, "刪除").first().click();
  await button(page, "確認刪除").click();
  await expect(page.getByText(/目標.*未達標/)).toBeVisible();
});
test("補登上個月的紀錄，從分析回到同一天", async ({ page }) => {
  await page.goto("/mood");
  await button(page, "＋ 新增心情紀錄").click();
  await page.getByLabel("紀錄日期").fill("2026-11-30");
  await button(page, "還好").click();
  await button(page, "儲存紀錄").click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.goto("/analyze?date=2026-11-30");
  await page.getByText("心情關鍵字").click();
  await expect(page.locator("article")).toContainText("還好");
  await page.getByLabel("下一個").click();
  await expect(page.locator("article")).toHaveCount(0);
});
test("冥想在背景暫停，完成後只保存一次，能刪除", async ({ page }) => {
  await page.goto("/find-peace");
  await page.getByText("冥想", { exact: true }).click();
  await page.getByText("身體掃描").click();
  await button(page, "1").click();
  await page.getByRole("switch").click();
  await button(page, "開始冥想").click();
  await expect(page.getByText("01:00")).toBeVisible();
  await page.clock.fastForward(15000);
  await expect(page.getByText(/小腿/)).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText("已暫停")).toBeVisible();
  await page.clock.fastForward(70000);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: false });
  });
  await button(page, "繼續冥想").click();
  await page.clock.fastForward(47000);
  await expect(page.getByText(/已記下/)).toBeVisible();
  await button(page, "完成").click();
  await page.reload();
  await expect(page.getByText("1 次 ・ 共 01:00")).toBeVisible();
  await page.goto("/my");
  await expect(page.locator('a[href="/meditation#records"]')).toContainText(
    "1",
  );
  await page.goto("/analyze");
  await expect(page.locator('a[href^="/meditation"]')).toContainText("01:00");
  await page.getByText("冥想", { exact: true }).click();
  await button(page, "刪除").click();
  await button(page, "確認刪除").click();
  await expect(page.getByText("這天還沒有冥想紀錄")).toBeVisible();
});
test("靜心計時可捨棄，提前結束只記錄實際秒數", async ({ page }) => {
  await page.goto("/meditation");
  await page.getByText("靜心計時").click();
  await button(page, "開始冥想").click();
  await page.clock.fastForward(5000);
  await button(page, "提早結束").click();
  await button(page, "捨棄這次練習").click();
  await expect(page.getByText("這天還沒有冥想紀錄")).toBeVisible();
  await button(page, "開始冥想").click();
  await page.clock.fastForward(12000);
  await button(page, "暫停").click();
  await page.clock.fastForward(60000);
  await button(page, "提早結束").click();
  await page.getByText(/儲存 .* 並結束/).click();
  await page.reload();
  const list = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
  );
  expect(list).toHaveLength(1);
  expect(list[0].seconds).toBeGreaterThanOrEqual(12);
  expect(list[0].seconds).toBeLessThan(16);
  expect(list[0].techniqueId).toBe("quiet");
});

test("睡前記下起點，隔天重開再修正實際入睡時間", async ({ page }) => {
  await page.goto("/sleep");
  await button(page, "準備睡了").click();
  await page.clock.fastForward(11 * 3600000);
  await page.reload();
  await button(page, "我醒了").click();
  await expect(page.getByLabel("入睡時間")).toHaveValue("20:00");
  await expect(page.getByLabel("起床時間")).toHaveValue("07:00");
  await page.getByLabel("入睡時間").fill("22:45");
  await button(page, "睡飽了").click();
  await button(page, "儲存紀錄").click();
  await expect(page.locator("article")).toContainText("8 小時 15 分");
  await page.reload();
  await expect(button(page, "準備睡了")).toBeVisible();
});
test("冥想途中重新整理會保留已完成的秒數", async ({ page }) => {
  await page.goto("/meditation");
  await button(page, "開始冥想").click();
  await page.clock.fastForward(8000);
  await page.reload();
  await expect(page.getByText(/1 次 ・ 共/)).toBeVisible();
});
