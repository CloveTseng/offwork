import { test, expect } from "@playwright/test";
test("提醒取消、啟用、切換星期與重新載入", async ({ page }) => {
  await page.goto("/my/notify");
  const switches = page.getByRole("switch");
  await expect(switches).toHaveCount(2);
  await page.getByAltText("新增通知").click();
  await page.getByText("取消", { exact: true }).click();
  await expect(switches).toHaveCount(2);
  await switches.first().click();
  await page.getByText("啟用", { exact: true }).click();
  await page.getByAltText("編輯提醒").first().click();
  await page.locator('label[for="1-tue"]').click();
  await expect(page.getByText("週一、三、四、五")).toBeVisible();
  await page.reload();
  await expect(switches.first()).toBeChecked();
  await expect(page.getByText("週一、三、四、五")).toBeVisible();
  await switches.first().click();
  await expect(switches.first()).not.toBeChecked();
});
test("新增後保留時間與 ID，刪除後不再出現", async ({ page }) => {
  await page.goto("/my/notify");
  await page.getByAltText("新增通知").click();
  await page.getByText("確定", { exact: true }).click();
  await page.getByText("現在不要").click();
  await page.reload();
  await expect(page.getByText("08:00")).toBeVisible();
  await page.getByAltText("編輯提醒").first().click();
  await page.getByRole("button", { name: "刪除" }).first().click();
  await page.getByRole("button", { name: "取消" }).click();
  await expect(page.getByText("08:00")).toBeVisible();
  await page.getByRole("button", { name: "刪除" }).first().click();
  await page.getByRole("button", { name: "確認刪除" }).click();
  await page.reload();
  await expect(page.getByRole("switch")).toHaveCount(2);
  await expect(page.getByText("08:00")).toHaveCount(0);
});
test("設定呼吸時長並重新載入", async ({ page }) => {
  await page.goto("/my/target/breath");
  await page.getByRole("button", { name: /呼吸進行時長/ }).click();
  await page.getByText("5 分鐘", { exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /呼吸進行時長/ }),
  ).toContainText("5");
});
test("跨日後跟著今天切換，歷史日期則保留", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-31T23:59:45+08:00") });
  await page.goto("/analyze");
  await expect(page.getByText("12/31", { exact: true })).toBeVisible();
  await page.clock.fastForward(20000);
  await expect(page.getByText("1/1", { exact: true })).toBeVisible();
  await page.getByLabel("上一個").click();
  await page.clock.fastForward(86400000);
  await expect(page.getByText("12/31", { exact: true })).toBeVisible();
});
test("沒有麥克風時仍能大吼，結束只存一次", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", { value: undefined }),
  );
  await page.goto("/yelling");
  await page.getByAltText("開始大吼").click();
  await expect(page.getByText(/未使用麥克風/)).toBeVisible();
  await page.waitForFunction(
    () => Number(sessionStorage.getItem("yellingTimeElapsed")) >= 1,
  );
  await page.getByAltText("停止大吼").click();
  await page.waitForURL("**/?openFeelingBetter*");
  const list = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
  );
  expect(list).toHaveLength(1);
  expect(list[0].peakDb).toBeUndefined();
});
test("呼吸練習切到背景會暫停", async ({ page }) => {
  await page.goto("/find-peace/box-breathe/breathing?minutes=1");
  await page.waitForFunction(
    () => Number(sessionStorage.getItem("breathingTimeElapsed")) >= 1,
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByAltText("繼續")).toHaveCount(1);
});

test("首頁和我的可以從同一個選單開始練習", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "下班儀式" }).click();
  await page.getByText("來吸幾口氣").click();
  await expect(page).toHaveURL(/find-peace/);
  await page.goto("/my");
  await page.getByText("開始下班儀式").click();
  await page.getByText("讓我吼一吼").click();
  await expect(page).toHaveURL(/yelling/);
});
test("儲存空間無法寫入時提示並保留這次設定", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.goto("/my/target/breath");
  await page.getByRole("button", { name: /呼吸進行時長/ }).click();
  await page.getByText("5 分鐘", { exact: true }).click();
  await expect(page.getByText(/無法儲存資料/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /呼吸進行時長/ }),
  ).toContainText("5");
});
test("睡眠目標直接按確定會保留原值", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "sleepTarget",
      JSON.stringify({ hours: 7, minutes: 30 }),
    ),
  );
  await page.goto("/my/target/sleep");
  await page.getByRole("button", { name: /睡眠時長/ }).click();
  await page.getByText("確定", { exact: true }).click();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("sleepTarget")!)),
  ).toEqual({ hours: 7, minutes: 30 });
});

test("大吼時離開分頁會停止收音並保存估算音量", async ({ page }) => {
  const hasAudio = await page.evaluate(
    () =>
      typeof window.AudioContext?.prototype.createMediaStreamDestination ===
      "function",
  );
  if (!hasAudio) {
    await page.goto("/yelling");
    await page.getByAltText("開始大吼").click();
    await expect(page.getByText(/未使用麥克風/)).toBeVisible();
    await page.waitForFunction(
      () => Number(sessionStorage.getItem("yellingTimeElapsed")) >= 1,
    );
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.getByAltText("開始大吼")).toBeVisible();
    const records = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
    );
    expect(records).toHaveLength(1);
    expect(records[0].peakDb).toBeUndefined();
    return;
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          const ctx = new AudioContext();
          const dest = ctx.createMediaStreamDestination();
          const source = ctx.createOscillator();
          source.connect(dest);
          source.start();
          const track = dest.stream.getAudioTracks()[0]!;
          Object.defineProperty(window, "testTrack", { value: track });
          return dest.stream;
        },
      },
    });
  });
  await page.goto("/yelling");
  await page.getByAltText("開始大吼").click();
  await page.waitForFunction(
    () => Number(sessionStorage.getItem("yellingTimeElapsed")) >= 1,
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByAltText("開始大吼")).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(window, "testTrack").readyState),
  ).toBe("ended");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
  );
  expect(saved).toHaveLength(1);
  expect(saved[0].peakDb).toBeGreaterThanOrEqual(30);
});
