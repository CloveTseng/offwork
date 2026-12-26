import { expect, test, type Page } from "./test";
import { readFile } from "node:fs/promises";
import { mockNative } from "./mockNative";

const mood = {
  id: "mood",
  kind: "mood",
  date: "2026-12-16",
  time: "19:00",
  score: 4,
  tags: ["公園"],
  note: "走路回家，買了 ☕",
};
const sleep = {
  id: "sleep",
  kind: "sleep",
  date: "2026-12-16",
  time: "07:00",
  score: 3,
  tags: [],
  note: "",
  bed: "23:00",
};
const data = {
  "journal.v1": JSON.stringify([mood, sleep]),
  practiceRecords: JSON.stringify([
    {
      type: "yelling",
      startedAt: new Date("2026-12-16T18:00:00+08:00").getTime(),
      seconds: 20,
      peakDb: 88,
    },
  ]),
  breathingTargetMinutes: "10",
  sleepTarget: '{"hours":7,"minutes":30}',
};
const backupFile = (content: object) => ({
  name: "offwork-backup.json",
  mimeType: "application/json",
  buffer: Buffer.from(
    JSON.stringify({
      app: "offwork",
      version: 1,
      exportedAt: "2026-12-16T12:00:00.000Z",
      journal: [],
      practice: [],
      settings: {},
      ...content,
    }),
  ),
});
const stored = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
/** 清除後只留下清除的時間 */
const cleared = { clearedAt: expect.any(String) };
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-16T20:30:00+08:00") });
});

async function open(page: Page, values: Record<string, string> = data) {
  await page.goto("/my");
  await page.evaluate((v) => Object.assign(localStorage, v), values);
  await page.reload();
  await page.getByRole("link", { name: /資料備份/ }).click();
  await expect(button(page, "匯出")).toBeEnabled();
}

test("匯出、清除再匯入，紀錄和設定都回得來", async ({ page }) => {
  await open(page);
  await expect(page.getByText("心情 1 筆、睡眠 1 筆、練習 1 筆")).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, "匯出").click(),
  ]);
  expect(download.suggestedFilename()).toBe("offwork-backup-2026-12-16.json");
  const file = await download.path();
  expect(JSON.parse(await readFile(file, "utf8")).journal).toEqual([
    mood,
    sleep,
  ]);

  await button(page, "清除全部資料").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("心情 1 筆、睡眠 1 筆、練習 1 筆");
  await dialog.getByRole("button", { name: "取消" }).click();
  expect(await stored(page)).toEqual(data);
  await button(page, "清除全部資料").click();
  await button(page, "全部清除").click();
  await expect(page.getByText("已清除這台裝置上的紀錄和設定。")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(button(page, "清除全部資料")).toBeFocused();
  await expect(page.getByText("目前還沒有紀錄")).toBeVisible();
  expect(await stored(page)).toEqual(cleared);
  // 不重新整理，其他頁也要跟著清空
  await page.goBack();
  await expect(page.getByText("記錄心情")).toBeVisible();
  await page.goForward();

  await page.locator("input[type=file]").setInputFiles(file);
  await expect(dialog).toContainText("2026/12/16 匯出");
  await expect(dialog).toContainText(
    "會加入心情 1 筆、睡眠 1 筆、練習 1 筆，還有睡眠目標、呼吸時長。",
  );
  expect(await stored(page)).toEqual(cleared);
  await dialog.getByRole("button", { name: "匯入" }).click();
  await expect(page.getByText(/^已加入心情 1 筆/)).toBeVisible();
  const restored = await stored(page);
  for (const [key, value] of Object.entries(data))
    expect(JSON.parse(restored[key]!)).toEqual(JSON.parse(value));
  await page.goBack();
  await expect(page.getByText(/放鬆 ・ 1 筆/)).toBeVisible();

  // 再選同一個檔案，不會多出重複的紀錄
  await page.goForward();
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(page.getByText(/沒有可以加入的內容.*3 筆/)).toBeVisible();
  expect(await stored(page)).toEqual(restored);
});

test("不能用的檔案說明原因，資料不變，同一個檔案可以再選一次", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const input = page.locator("input[type=file]");
  const broken = {
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  };
  for (let i = 0; i < 2; i++) {
    await input.setInputFiles(broken);
    await expect(page.getByText(/這個檔案讀不出內容/)).toBeInViewport();
    await input.setInputFiles(backupFile({ version: 2 }));
    await expect(page.getByText(/較新的版本/)).toBeVisible();
  }
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await stored(page)).toEqual(data);
});

test("裝置上已有的內容不變，只加入沒有的；取消就不匯入", async ({ page }) => {
  await open(page);
  const input = page.locator("input[type=file]");
  const breathing = { type: "breathing", startedAt: 1000, seconds: 60 };
  const file = backupFile({
    practice: [breathing],
    journal: [
      { ...mood, note: "舊版本" },
      { ...mood, id: "new", time: "12:00" },
      { ...sleep, id: "again", bed: "22:00" },
      { ...mood, id: "bad", score: 0 },
    ],
    settings: { breathingTargetMinutes: 3 },
  });
  await input.setInputFiles(file);
  const dialog = page.getByRole("dialog", { name: "匯入這份備份？" });
  for (const text of [
    "會加入心情 1 筆、練習 1 筆。",
    "1 筆這台裝置已經有了",
    "1 筆睡眠和其他睡眠紀錄重疊",
    "1 筆格式不對",
    "呼吸時長維持這台裝置目前的設定",
  ])
    await expect(dialog).toContainText(text);
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await stored(page)).toEqual(data);
  await input.setInputFiles(file);
  // 連按兩下只匯入一次，結果不會被第二次蓋掉
  await dialog.getByRole("button", { name: "匯入" }).dblclick();
  await expect(page.getByText("已加入心情 1 筆、練習 1 筆。")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("已加入心情 1 筆、練習 1 筆。")).toBeVisible();
  const after = await stored(page);
  expect(JSON.parse(after["journal.v1"]!)).toEqual([
    { ...mood, id: "new", time: "12:00" },
    mood,
    sleep,
  ]);
  expect(JSON.parse(after.practiceRecords!)).toEqual([
    breathing,
    ...JSON.parse(data.practiceRecords),
  ]);
  for (const key of ["breathingTargetMinutes", "sleepTarget"] as const)
    expect(after[key]).toBe(data[key]);
});

test("清除後，各分頁寫到一半的草稿和「準備睡了」都不留", async ({
  page,
  context,
}) => {
  await open(page, {
    ...data,
    sleepStart: String(Date.parse("2026-12-16T12:00:00Z")),
  });
  const draft = async (tab: Page, text: string) => {
    await tab.getByRole("button", { name: "＋ 新增心情紀錄" }).click();
    await tab.locator("textarea").fill(text);
    await tab.keyboard.press("Escape");
  };
  const other = await context.newPage();
  await other.goto("/mood");
  await draft(other, "另一個分頁");
  await other.getByRole("link", { name: "我的" }).click();
  await page.goBack();
  await page.getByRole("link", { name: "心情", exact: true }).click();
  await draft(page, "這個分頁");
  await page.getByRole("link", { name: "我的" }).click();
  await page.getByRole("link", { name: /資料備份/ }).click();
  await button(page, "清除全部資料").click();
  await button(page, "全部清除").click();
  await expect(page.getByText("已清除這台裝置上的紀錄和設定。")).toBeVisible();
  await page.goBack();
  for (const tab of [page, other]) {
    await tab.getByRole("link", { name: "心情", exact: true }).click();
    await tab.getByRole("button", { name: "＋ 新增心情紀錄" }).click();
    await expect(tab.locator("textarea")).toHaveValue("");
    await tab.keyboard.press("Escape");
  }
  await page.goto("/sleep");
  await expect(page.getByRole("button", { name: /準備睡了/ })).toBeVisible();
});

test("儲存空間不夠時，原本的資料一筆都不會少", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "journal.v1" && value.length > 500)
        throw new DOMException("full", "QuotaExceededError");
      write.call(this, key, value);
    };
  });
  await page.locator("input[type=file]").setInputFiles(
    backupFile({
      journal: [{ ...mood, id: "long", note: "字".repeat(300) }],
      practice: [{ type: "breathing", startedAt: 1, seconds: 60 }],
      settings: { reminders: [] },
    }),
  );
  await page.getByRole("dialog").getByRole("button", { name: "匯入" }).click();
  await expect(page.getByText(/這次沒有匯入任何資料/)).toBeVisible();
  expect(await stored(page)).toEqual(data);
});

for (const platform of ["ios", "android"])
  test(`${platform} 用分享選單匯出，匯入提醒會先問通知權限，清除會取消提醒`, async ({
    page,
  }) => {
    await page.addInitScript(mockNative, platform);
    await page.goto("/my/data");
    const calls = (method: string) =>
      page.evaluate(
        (name) =>
          (Reflect.get(window, "nativeCalls") as any[])
            .filter((call) => call.method === name)
            .map((call) => call.options),
        method,
      );
    await expect(page.getByText(/刪除 App 裡的所有紀錄/)).toBeVisible();

    await button(page, "匯出").click();
    await expect(page.getByText(/請到你選的 App 確認/)).toBeVisible();
    const [written] = await calls("writeFile");
    expect(written).toMatchObject({
      path: "backup/offwork-backup-2026-12-16.json",
      directory: "CACHE",
      encoding: "utf8",
    });
    expect(JSON.parse(written.data).settings).toEqual({
      breathingTargetMinutes: 10,
    });
    expect((await calls("share"))[0].files).toEqual([
      "file:///cache/backup/offwork-backup-2026-12-16.json",
    ]);
    await page.evaluate(() => Reflect.set(window, "cancelShare", true));
    await button(page, "匯出").click();
    await expect.poll(async () => (await calls("share")).length).toBe(2);
    await expect(button(page, "匯出")).toBeEnabled();
    await expect(page.getByText(/請到你選的 App|匯出失敗/)).toHaveCount(0);

    const reminder = {
      id: "1",
      type: "睡眠",
      hour: 11,
      min: 0,
      isMorning: false,
      days: ["mon", "tue"],
      isNotify: true,
    };
    await page.locator("input[type=file]").setInputFiles(
      backupFile({
        journal: [mood, sleep],
        settings: { reminders: [reminder] },
      }),
    );
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "匯入" })
      .click();
    await expect(page.getByText(/^已加入心情 1 筆、睡眠 1 筆/)).toBeVisible();
    expect(await calls("requestPermissions")).toHaveLength(1);
    await expect
      .poll(async () => (await calls("schedule")).at(-1)?.notifications.length)
      .toBe(2);
    const inserted = (await calls("executeSet")).at(-1).set;
    expect(inserted.map((op: any) => op.values[0])).toEqual(["sleep", "mood"]);

    const canceled = (await calls("cancelAll")).length;
    const removed = (await calls("rmdir")).length;
    await button(page, "清除全部資料").click();
    await button(page, "全部清除").click();
    await expect(
      page.getByText("已清除這台裝置上的紀錄和設定。"),
    ).toBeVisible();
    expect((await calls("executeSet")).at(-1).set[0].statement).toBe(
      "DELETE FROM journal_entries",
    );
    await expect
      .poll(async () => (await calls("cancelAll")).length)
      .toBeGreaterThan(canceled);
    expect((await calls("rmdir")).length).toBe(removed + 1);
    expect(await calls("schedule")).toHaveLength(1);
    await expect(page.getByText("目前還沒有紀錄")).toBeVisible();
  });

test("App 沒拿到通知權限時說明提醒不會響，資料庫寫不進去時不說已清除", async ({
  page,
}) => {
  await page.addInitScript(mockNative, "ios");
  await page.goto("/my/data");
  await expect(button(page, "匯出")).toBeEnabled();
  await page.evaluate(() => Reflect.set(window, "denyNotifications", true));
  const reminder = {
    id: "1",
    type: "睡眠",
    hour: 11,
    min: 0,
    isMorning: false,
    days: ["mon"],
    isNotify: true,
  };
  await page
    .locator("input[type=file]")
    .setInputFiles(backupFile({ settings: { reminders: [reminder] } }));
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "匯入" }).click();
  await expect(
    page.getByText("已加入提醒。通知權限沒有開啟，提醒不會響"),
  ).toBeVisible();

  await page.evaluate(() => Reflect.set(window, "failWrites", true));
  await button(page, "清除全部資料").click();
  await button(page, "全部清除").click();
  await expect(page.getByText("清除失敗，請再試一次。")).toBeVisible();
  await page.evaluate(() => Reflect.set(window, "failWrites", false));
  await button(page, "清除全部資料").click();
  await button(page, "全部清除").click();
  await expect(page.getByText("已清除這台裝置上的紀錄和設定。")).toBeVisible();
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.startsWith("pending:")),
    ),
  ).toEqual([]);
});
