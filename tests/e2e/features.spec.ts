import { readFile } from "node:fs/promises";
import { expect, records, test, type Page } from "./test";

test("齒輪打開設定頁，看得到目前的值，各頁返回後回到設定", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("breathingTargetMinutes", "10"),
  );
  await page.goto("/my");
  // 第一個是往下捲才出現的置頂列
  await page.locator('a[href="/my/settings"]').last().click();
  await expect(page).toHaveURL(/\/my\/settings$/);
  await expect(page.getByText("10 分鐘")).toBeVisible();
  for (const [name, url] of [
    [/呼吸時長/, "/my/target/breath"],
    [/睡眠時長/, "/my/target/sleep"],
    [/通知/, "/my/notify"],
    [/資料備份/, "/my/data"],
    [/使用說明與支援/, "/support"],
    [/隱私權政策/, "/privacy"],
    [/開放原始碼授權/, "/licenses"],
  ] as const) {
    await page.getByRole("link", { name }).click();
    await expect(page).toHaveURL(url);
    await page.getByRole("button", { name: /返回/ }).click();
    await expect(page).toHaveURL(/\/my\/settings$/);
  }
});
test("直接打開說明頁時，返回會到我的", async ({ page }) => {
  await page.goto("/support");
  await page.getByRole("button", { name: "返回上一頁" }).click();
  await expect(page).toHaveURL(/\/my$/);
});

test("從分析頁的呼吸卡看當天紀錄，能換日期、能刪除", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-16T20:00:00+08:00"));
  await page.addInitScript(() => {
    if (localStorage.getItem("practiceRecords")) return;
    const at = (day: number, hour: number) =>
      new Date(2026, 11, day, hour).getTime();
    localStorage.setItem(
      "practiceRecords",
      JSON.stringify([
        {
          type: "breathing",
          startedAt: at(15, 9),
          seconds: 60,
          techniqueId: "4-7-8",
        },
        {
          type: "breathing",
          startedAt: at(16, 9),
          seconds: 180,
          techniqueId: "box-breathe",
        },
        { type: "meditation", startedAt: at(16, 10), seconds: 300 },
      ]),
    );
  });
  await page.goto("/analyze?date=2026-12-15");
  await page.getByRole("link", { name: /呼吸.*分鐘/ }).click();
  await expect(page).toHaveURL("/find-peace?date=2026-12-15#records");
  const history = page.locator("main section", {
    has: page.getByRole("heading", { name: "呼吸紀錄" }),
  });
  await expect(
    history.getByRole("heading", { name: "呼吸紀錄" }),
  ).toBeInViewport();
  await expect(history.getByText("4-7-8 呼吸")).toBeVisible();
  await expect(history.getByText("1 次 ・ 共 01:00")).toBeVisible();
  // 返回要回到剛才的分析頁和日期
  await page.getByRole("button", { name: "返回上一頁" }).click();
  await expect(page).toHaveURL("/analyze?date=2026-12-15");
  await page.goForward();
  await expect(history.getByText("4-7-8 呼吸")).toBeVisible();
  await history.getByRole("button", { name: "回到今天" }).click();
  await expect(history.getByText("4-4-4-4 方格呼吸")).toBeVisible();
  await history.getByRole("button", { name: "刪除" }).click();
  await page.getByRole("button", { name: "確認刪除" }).click();
  await expect(history.getByText("這天還沒有呼吸紀錄")).toBeVisible();
  expect((await records(page)).map((r: { type: string }) => r.type)).toEqual([
    "breathing",
    "meditation",
  ]);
});

test("提早結束呼吸後按返回，不會自己開始新的練習", async ({ page }) => {
  await page.goto("/find-peace/calm-breathe");
  await page.getByText("開始", { exact: true }).click();
  await expect(page).toHaveURL(/breathing/);
  await page.getByAltText("結束練習").click({ timeout: 10_000 });
  await expect(page).toHaveURL(/openFeelingCalm/);
  await page.goBack();
  await expect(page).toHaveURL(/\/find-peace\/calm-breathe$/);
});

test("等待麥克風授權的時間不算進大吼", async ({ page }) => {
  await page.addInitScript(() => {
    // Windows 的 WebKit 沒有 AudioContext
    window.AudioContext ??= class {
      async close() {}
    } as unknown as typeof AudioContext;
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: () =>
          new Promise((_, reject) => {
            Object.assign(window, {
              deny: () => reject(new DOMException("", "NotAllowedError")),
            });
          }),
      },
    });
  });
  await page.goto("/yelling");
  const start = page.getByAltText("開始大吼");
  await start.click();
  await expect(page.getByText("等待麥克風授權，還沒開始計時")).toBeVisible();
  await page.waitForTimeout(1500);
  // 還沒授權就停止：不存紀錄，也不顯示「你釋放了 0 秒」
  await page.getByAltText("停止大吼").click();
  await expect(page).toHaveURL(/\/$/);
  expect(await records(page)).toEqual([]);

  await page.goto("/yelling");
  await start.click();
  await page.waitForTimeout(2500);
  await page.evaluate(() => Reflect.get(window, "deny")());
  await expect(page.getByText("未使用麥克風，僅顯示動畫")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByAltText("停止大吼").click();
  await expect(page).toHaveURL(/openFeelingBetter/);
  const [record] = await records(page);
  expect(record.seconds).toBeGreaterThanOrEqual(1);
  expect(record.seconds).toBeLessThanOrEqual(2);
});

test("網頁開著時到點會跳通知，點了打開對應頁面；首頁顯示提醒時間", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const shown: object[] = [];
    class FakeNotification {
      static permission = "default";
      static async requestPermission() {
        return (FakeNotification.permission = "granted");
      }
      onclick?: () => void;
      constructor(title: string, options: object) {
        shown.push({ title, ...options });
        Object.assign(window, { lastNotification: this });
      }
      close() {}
    }
    Object.assign(window, { Notification: FakeNotification, shown });
  });
  // 星期三
  await page.clock.install({ time: new Date("2026-12-16T17:58:00+08:00") });
  await page.goto("/my/notify");
  await page.getByRole("switch").first().click();
  await page.getByText("啟用", { exact: true }).click();
  await expect(page.getByText(/網頁開著時會準時通知你/)).toBeVisible();
  // 換到別的頁面一樣會響
  await page.getByAltText("返回").click();
  await page.getByRole("link", { name: "首頁" }).click();
  await expect(
    page.getByRole("link", { name: "下班儀式｜下午 06:00" }),
  ).toHaveAttribute("href", "/my/notify");
  await page.clock.runFor(180_000);
  const shown = await page.evaluate(() => Reflect.get(window, "shown"));
  expect(shown).toHaveLength(1);
  expect(shown[0].title).toBe("下班了，也讓腦袋收工吧！");
  await page.evaluate(() => Reflect.get(window, "lastNotification").onclick());
  await expect(page).toHaveURL(/openCeremony=true/);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("以前就開啟的提醒，可以在通知頁補上瀏覽器通知權限；首頁顯示最快會響的那筆", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeNotification {
      static permission = "default";
      static async requestPermission() {
        return (FakeNotification.permission = "granted");
      }
    }
    Object.assign(window, { Notification: FakeNotification });
    const reminder = {
      type: "下班儀式",
      min: 0,
      isMorning: false,
      days: ["wed"],
      isNotify: true,
    };
    localStorage.setItem(
      "reminders",
      JSON.stringify([
        { ...reminder, id: "late", hour: 8 },
        { ...reminder, id: "soon", hour: 6 },
      ]),
    );
  });
  await page.clock.setFixedTime(new Date("2026-12-16T12:00:00+08:00"));
  await page.goto("/");
  await page.getByRole("link", { name: "下班儀式｜下午 06:00" }).click();
  const allow = page.getByRole("button", { name: "允許通知" });
  await expect(page.getByText(/還沒允許瀏覽器通知/)).toBeVisible();
  await allow.click();
  await expect(page.getByText(/網頁開著時會準時通知你/)).toBeVisible();
  await expect(allow).toHaveCount(0);
});

test("倒數時點返回，再按一次返回就離開呼吸法", async ({ page }) => {
  await page.goto("/find-peace");
  await page.getByRole("heading", { name: /方格呼吸/ }).click();
  await page.getByText("開始", { exact: true }).click();
  await expect(page).toHaveURL(/breathing/);
  await page.getByRole("button", { name: /返回/ }).click();
  await expect(page).toHaveURL(/\/find-peace\/box-breathe$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/find-peace$/);
});

test("提醒可以匯出成行事曆檔，沒有開啟的提醒時不顯示", async ({ page }) => {
  await page.goto("/my/notify");
  const add = page.getByRole("button", { name: "加入行事曆" });
  await expect(page.getByRole("switch")).toHaveCount(2);
  await expect(add).toHaveCount(0);
  await page.getByRole("switch").first().click();
  await page.getByText("啟用", { exact: true }).click();
  const download = page.waitForEvent("download");
  await add.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("offwork-reminders.ics");
  const text = await readFile((await file.path())!, "utf8");
  expect(text).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
  await expect(page.getByText(/檔案已下載/)).toBeVisible();
  // 關掉提醒後，仍然要說明行事曆裡的要自己刪
  await page.getByRole("switch").first().click();
  await expect(add).toHaveCount(0);
  await expect(page.getByText(/也要到行事曆裡刪除/)).toBeVisible();
});

test("寫到一半重新整理，草稿和打到一半的關鍵字都還在，存好後清除", async ({
  page,
}) => {
  await page.goto("/mood");
  const add = page.getByRole("button", { name: "＋ 新增心情紀錄" });
  const note = page.getByPlaceholder("今天發生了什麼事？");
  const tag = page.getByLabel("自訂關鍵字");
  await add.click();
  await note.fill("寫到一半");
  await tag.fill("加班");
  await page.reload();
  await add.click();
  await expect(note).toHaveValue("寫到一半");
  await expect(tag).toHaveValue("加班");
  await page.getByRole("button", { name: "很開心", exact: true }).click();
  await page.getByRole("button", { name: "儲存紀錄" }).click();
  await expect(page.getByText("#加班")).toBeVisible();
  await page.reload();
  await add.click();
  await expect(note).toHaveValue("");
});

test("輸入法選字時按 Enter 不會加入關鍵字", async ({ page }) => {
  await page.goto("/mood");
  await page.getByRole("button", { name: "＋ 新增心情紀錄" }).click();
  const tag = page.getByLabel("自訂關鍵字");
  await tag.fill("散步");
  await tag.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await tag.dispatchEvent("keydown", { key: "Enter", keyCode: 229 });
  await expect(tag).toHaveValue("散步");
  await tag.press("Enter");
  await expect(tag).toHaveValue("");
  await expect(page.getByRole("button", { name: "散步" })).toBeVisible();
});

test("面板往下拖一點會彈回，拖過三成就關閉，也有給報讀器的關閉鈕", async ({
  page,
}) => {
  await page.goto("/?openCeremony");
  const sheet = page.getByRole("dialog", { name: "下班儀式" });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(400);
  const top = async () => (await sheet.boundingBox())!.y;
  const start = await top();
  const drag = async (distance: number) => {
    // 按在橫桿下方 15px，以前只有 5px 高，按不到
    await page.mouse.move(195, start + 40);
    await page.mouse.down();
    await page.mouse.move(195, start + 40 + distance, { steps: 4 });
    await page.mouse.up();
  };
  await drag(60);
  await expect.poll(top).toBe(start);
  await drag(400);
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: "下班儀式" }).click();
  await page.getByRole("button", { name: "關閉視窗" }).press("Enter");
  await expect(sheet).toHaveCount(0);
});

test("別的分頁新增提醒後，這一頁再修改不會蓋掉", async ({ page, context }) => {
  await page.goto("/my/notify");
  const other = await context.newPage();
  await other.goto("/my/notify");
  await other.evaluate(() => {
    const reminder = {
      id: "from-other-tab",
      type: "睡眠",
      hour: 10,
      min: 0,
      isMorning: false,
      days: ["mon"],
      isNotify: true,
    };
    localStorage.setItem("reminders", JSON.stringify([reminder]));
  });
  await expect(page.getByRole("switch")).toHaveCount(1);
  await page.getByRole("switch").click();
  const saved = await page.evaluate(() => localStorage.getItem("reminders"));
  expect(JSON.parse(saved!)).toMatchObject([
    { id: "from-other-tab", isNotify: false },
  ]);
});

test("每一頁分享時的標題都和分頁標題相同", async ({ page }) => {
  for (const [path, title] of [
    ["/support", "使用說明與支援"],
    ["/find-peace/box-breathe", "4-4-4-4 方格呼吸"],
  ] as const) {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} | 健康生活 OFFWORK APP`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      await page.title(),
    );
  }
});

test("分頁被瀏覽器收起來時清除了全部資料，舊草稿不會再出現", async ({
  page,
}) => {
  await page.goto("/mood");
  const add = page.getByRole("button", { name: "＋ 新增心情紀錄" });
  const note = page.getByPlaceholder("今天發生了什麼事？");
  await add.click();
  await note.fill("不想留下的內容");
  await page.reload();
  await page.evaluate(() =>
    localStorage.setItem("clearedAt", String(Date.now() + 1000)),
  );
  // 離開頁面時內容沒變，不會再存一次
  await page.reload();
  await add.click();
  await expect(note).toHaveValue("");
});

test("清除睡眠起點後，寫到一半的內容還能從新增紀錄打開", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-16T07:30:00+08:00") });
  await page.goto("/sleep");
  await page.evaluate(() =>
    localStorage.setItem(
      "sleepStart",
      String(new Date("2026-12-15T23:30:00+08:00").getTime()),
    ),
  );
  await page.reload();
  await page.getByRole("button", { name: "我醒了" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("textbox").last().fill("夢到海邊");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.getByRole("button", { name: "清除起點" }).click();
  await page.getByRole("button", { name: "＋ 新增睡眠紀錄" }).click();
  await expect(sheet.getByRole("textbox").last()).toHaveValue("夢到海邊");
});
