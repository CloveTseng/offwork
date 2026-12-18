import { test, expect, type Locator } from "@playwright/test";

test("寫到一半關掉編輯面板，草稿還在；按取消才清掉", async ({ page }) => {
  await page.goto("/mood");
  const add = page.getByRole("button", { name: "＋ 新增心情紀錄" });
  const note = page.locator("textarea");
  await add.click();
  await note.fill("寫到一半");
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);
  await page.getByRole("link", { name: "我的" }).click();
  await page.getByRole("link", { name: "心情", exact: true }).click();
  await add.click();
  await expect(note).toHaveValue("寫到一半");
  // 打開前一天的新增看一下，不會蓋掉今天寫到一半的內容
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "上一個" }).click();
  await add.click();
  await expect(note).toHaveValue("");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "下一個" }).click();
  await add.click();
  await expect(note).toHaveValue("寫到一半");
  await page.getByRole("button", { name: "取消" }).click();
  await add.click();
  await expect(note).toHaveValue("");
});

test("視窗開啟時焦點移進去，Escape 關閉後回到原本的按鈕", async ({ page }) => {
  await page.goto("/mood");
  const trigger = page.getByRole("button", { name: /選擇日期/ });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "選擇日期" });
  await expect(dialog).toBeFocused();
  await expect(page.locator(".app-content")).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".app-content")).not.toHaveAttribute("inert");
  await expect(trigger).toBeFocused();
});

test("換頁時視窗還開著，新頁面仍然可以操作", async ({ page }) => {
  await page.goto("/?openCeremony=true");
  await page.getByText("來吸幾口氣").click();
  await expect(page).toHaveURL(/find-peace/);
  await expect(page.locator(".app-content")).not.toHaveAttribute("inert");
});

test("收合的提醒卡不能用鍵盤按到看不見的刪除", async ({ page }) => {
  await page.goto("/my/notify");
  const remove = page.getByRole("button", { name: "刪除" }).first();
  const toggle = page.getByRole("button", { name: "編輯提醒" }).first();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await remove.focus();
  await expect(remove).toBeFocused();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await remove.focus();
  await expect(remove).not.toBeFocused();
});

test("時間滾輪可以用方向鍵調整，並唸出目前的數值", async ({ page }) => {
  await page.goto("/my/target/sleep");
  await page.getByRole("button", { name: /睡眠時長/ }).click();
  const hours = page.getByRole("spinbutton", { name: "時" });
  await expect(hours).toHaveAttribute("aria-valuenow", "8");
  await hours.press("ArrowDown");
  await expect(hours).toHaveAttribute("aria-valuenow", "7");
  await page.getByRole("button", { name: "確定" }).click();
  await expect(page.getByRole("button", { name: /睡眠時長/ })).toContainText(
    "7",
  );
});

test("四個分頁的底部選單在同一個高度", async ({ page }) => {
  const tops: number[] = [];
  for (const path of ["/", "/mood", "/analyze", "/my"]) {
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: "主要頁面" });
    await expect(nav).toBeVisible();
    tops.push(Math.round((await nav.boundingBox())!.y));
  }
  expect(new Set(tops).size, tops.join()).toBe(1);
});

test("沒有改過的草稿不留，離開頁面再回來新增會用當下的時間", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-16T10:00:00+08:00") });
  await page.goto("/");
  await page.getByRole("link", { name: "心情", exact: true }).click();
  const add = page.getByRole("button", { name: "＋ 新增心情紀錄" });
  await add.click();
  const time = page.locator('input[type="time"]');
  await expect(time).toHaveValue("10:00");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await page.clock.setSystemTime(new Date("2026-12-16T13:00:00+08:00"));
  await page.getByRole("link", { name: "心情", exact: true }).click();
  await add.click();
  await expect(time).toHaveValue("13:00");
});

test("視窗太矮時，手機外框和裡面的按鈕都在畫面內", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto("/mood");
  const bottomOf = async (locator: Locator) => {
    const box = (await locator.boundingBox())!;
    return box.y + box.height;
  };
  const frame = await page.locator(".app-viewport").boundingBox();
  expect(frame!.y).toBeGreaterThanOrEqual(0);
  expect(
    await bottomOf(page.getByRole("navigation", { name: "主要頁面" })),
  ).toBeLessThanOrEqual(650);
  await page.goto("/my/target/sleep");
  await page.getByRole("button", { name: /睡眠時長/ }).click();
  const confirm = page.getByRole("button", { name: "確定" });
  await expect.poll(() => bottomOf(confirm)).toBeLessThanOrEqual(650);
});

test("開著視窗時仍然看得到、關得掉儲存失敗的警告", async ({ page }) => {
  await page.goto("/?openCeremony=true");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("offwork:storage-error")),
  );
  const warning = page.getByText(/無法儲存資料/);
  await expect(warning).toBeVisible();
  await page.getByRole("button", { name: "關閉", exact: true }).click();
  await expect(warning).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("不存在的網址顯示中文說明，可以回首頁", async ({ page }) => {
  const response = await page.goto("/nope");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "找不到這個頁面" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "回到首頁" }).click();
  await expect(page.getByText("啟動下班人生")).toBeVisible();
});

test("授權頁列出網頁套件和字型", async ({ page }) => {
  await page.goto("/support");
  await page.getByText(/開放原始碼授權/).click();
  await expect(page.getByText("Noto Sans TC")).toBeVisible();
  await expect(page.getByText("vue-router", { exact: true })).toBeVisible();
});
