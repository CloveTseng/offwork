import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4186";
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL,
    browserName:
      process.env.PLAYWRIGHT_BROWSER === "webkit" ? "webkit" : "chromium",
    channel:
      process.env.PLAYWRIGHT_BROWSER === "webkit"
        ? undefined
        : process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 390, height: 844 },
    timezoneId: "Asia/Taipei",
  },
  webServer: {
    command: "node .output/server/index.mjs",
    url: baseURL,
    env: { HOST: "127.0.0.1", PORT: "4186" },
  },
});
