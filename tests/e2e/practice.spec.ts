import { test, expect, type Page } from "@playwright/test";

const records = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
  );
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { value, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

test("直接開啟或重新整理呼吸練習，時長照網址上的分鐘數", async ({ page }) => {
  await page.clock.install();
  await page.goto("/find-peace/box-breathe/breathing?minutes=1");
  await expect(page.getByText("01:00", { exact: true })).toBeVisible();
  await page.goto("/find-peace/box-breathe/breathing?minutes=10");
  // Nuxt 接管頁面時會把網址參數拿掉幾毫秒再放回去，等畫面更新後再重新整理
  await expect(page.getByText("10:00", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("10:00", { exact: true })).toBeVisible();
  await page.goto("/find-peace/box-breathe/breathing?minutes=999");
  await expect(page.getByText("03:00", { exact: true })).toBeVisible();
});

test("呼吸練習切到背景先存檔，回來看得到已暫停，繼續後更新同一筆", async ({
  page,
}) => {
  await page.goto("/find-peace/box-breathe/breathing?minutes=1");
  await page.waitForFunction(
    () => Number(sessionStorage.getItem("breathingTimeElapsed")) >= 1,
  );
  await setHidden(page, true);
  const [first, ...others] = await records(page);
  expect(others).toHaveLength(0);
  await setHidden(page, false);
  await expect(page.getByText("已暫停").first()).toBeVisible();
  const resume = page.getByRole("button", { name: "繼續" });
  // 透明的按鈕對 Playwright 來說也算看得見，所以直接檢查實際的不透明度
  await expect(resume.locator("xpath=../..")).toHaveCSS("opacity", "1");
  await resume.click();
  await page.waitForFunction(
    (seconds) =>
      Number(sessionStorage.getItem("breathingTimeElapsed")) > seconds,
    first.seconds,
  );
  await page.getByRole("link", { name: "結束練習" }).click();
  await page.waitForURL("**/?openFeelingCalm*");
  const saved = await records(page);
  expect(saved).toHaveLength(1);
  expect(saved[0].startedAt).toBe(first.startedAt);
  expect(saved[0].seconds).toBeGreaterThan(first.seconds);
});

test("練習時保持螢幕亮著，暫停就放開", async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { wakeLog: log });
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: async () => {
          log.push("request");
          return { release: async () => void log.push("release") };
        },
      },
    });
  });
  const log = () => page.evaluate(() => Reflect.get(window, "wakeLog"));
  await page.goto("/meditation");
  await page.getByRole("button", { name: "開始冥想" }).click();
  await expect.poll(log).toEqual(["request"]);
  await page.getByRole("button", { name: "暫停" }).click();
  await expect.poll(log).toEqual(["request", "release"]);
  await page.getByRole("button", { name: "繼續冥想" }).click();
  await expect.poll(log).toEqual(["request", "release", "request"]);
  await page.getByRole("button", { name: "提早結束" }).click();
  await expect.poll(log).toEqual(["request", "release", "request", "release"]);
});

test("兩個分頁各自記錄，不會互相蓋掉", async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) await tab.goto("/meditation");
  // 兩個分頁都讀完舊資料後才開始寫入
  for (const tab of [page, other]) {
    await tab.getByRole("button", { name: "開始冥想" }).click();
    await expect(tab.getByText("02:58")).toBeVisible();
    await tab.getByRole("button", { name: "提早結束" }).click();
    await tab.getByRole("button", { name: /並結束/ }).click();
  }
  expect(await records(page)).toHaveLength(2);

  for (const tab of [page, other]) await tab.goto("/mood");
  for (const tab of [page, other]) {
    await tab.getByRole("button", { name: "＋ 新增心情紀錄" }).click();
    await tab.getByRole("button", { name: "很開心" }).click();
    await tab.getByRole("button", { name: "儲存紀錄" }).click();
  }
  await expect(other.locator("article")).toHaveCount(2);
  await expect(page.locator("article")).toHaveCount(2);
});

test("選好的日期寫進網址，重新整理不變，點底部選單回到今天", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-14T20:00:00+08:00") });
  await page.goto("/mood");
  await page.getByLabel("上一個").click();
  await expect(page).toHaveURL(/\/mood\?date=2026-12-13$/);
  await page.reload();
  await expect(page.getByText("2026/12/13")).toBeVisible();
  await page.getByRole("link", { name: "心情", exact: true }).click();
  await expect(page).toHaveURL(/\/mood$/);
  await expect(page.getByText("今天 ・ 2026/12/14")).toBeVisible();

  await page.goto("/analyze?date=2026-12-10");
  await page.getByRole("link", { name: /^大吼/ }).click();
  await expect(page).toHaveURL(/\/analysis\?date=2026-12-10$/);
  await page.getByRole("link", { name: "返回" }).click();
  await expect(page).toHaveURL(/\/analyze\?date=2026-12-10$/);
});

test("大吼次數顯示實際數字，圖例和格子用同一組級距", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-14T20:00:00+08:00") });
  await page.addInitScript(() =>
    localStorage.setItem(
      "practiceRecords",
      JSON.stringify(
        Array.from({ length: 12 }, (_, i) => ({
          type: "yelling",
          startedAt:
            new Date("2026-12-14T18:00:00+08:00").getTime() + i * 60000,
          seconds: 5,
          peakDb: 80,
        })),
      ),
    ),
  );
  await page.goto("/analysis");
  await expect(page.getByText(/^12\s*次$/)).toBeVisible();
  await expect(page.getByText("5 次以上")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "大吼時段圖，18 點最多，共 12 次" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "年", exact: true }).click();
  await expect(page.getByText("20 次以上")).toBeVisible();
  await page.goto("/my");
  await expect(page.getByRole("link", { name: /大吼 12 次/ })).toBeVisible();
});
