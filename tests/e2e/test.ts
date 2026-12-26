import { test as base, type Page } from "@playwright/test";

/**
 * 頁面是預先產生的，內容出現時按鈕還沒開始運作，太早點不會有反應。
 * 打開或重新整理頁面後，先等 Vue 接手。
 */
function waitForApp(page: Page) {
  const { goto, reload } = page;
  const ready = () =>
    page.waitForFunction(
      () => Reflect.get(window, "useNuxtApp")?.().isHydrating === false,
    );
  page.goto = async (...args) => {
    const response = await goto.apply(page, args);
    await ready();
    return response;
  };
  page.reload = async (...args) => {
    const response = await reload.apply(page, args);
    await ready();
    return response;
  };
}

export const test = base.extend({
  context: async ({ context }, use) => {
    const { newPage } = context;
    context.newPage = async () => {
      const page = await newPage.apply(context);
      waitForApp(page);
      return page;
    };
    await use(context);
  },
});
export { expect, type Locator, type Page } from "@playwright/test";

/** 存在瀏覽器裡的練習紀錄 */
export const records = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("practiceRecords") ?? "[]"),
  );
/** 模擬切到背景，或回到畫面 */
export const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { value, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
