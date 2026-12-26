import { readdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import { BREATHING_TECHNIQUES } from "./app/utils/breathing";

// 社群分享圖必須是絕對網址；換網域時設定環境變數 NUXT_PUBLIC_SITE_URL 即可
const siteUrl = (
  process.env.NUXT_PUBLIC_SITE_URL || "https://offwork.clovetseng.dev"
).replace(/\/$/, "");
const ogImage = `${siteUrl}/ogImage.webp`;

// 畫面上固定文案用到的字。Noto Sans TC 全部切片很大，只下載用得到的字，首頁字型才會小。
// 建置時直接從原始碼收集，改文案不必另外維護；使用者自己打的字改用系統字型（font-system）
const usedCharacters = [
  ...new Set(
    readdirSync("app", { recursive: true, encoding: "utf8" })
      .filter((file) => /\.(vue|ts)$/.test(file))
      .map((file) =>
        readFileSync(`app/${file}`, "utf8")
          .replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, "")
          .replace(/(^|\s)\/\/.*$/gm, ""),
      )
      .join("")
      .replace(/[\x00-\x7f]/g, ""),
  ),
]
  .sort()
  .join("");
// Google 一次大約只能挑 800 個字，超過會改回傳整套字型，畫面正常但檔案大好幾倍
if (usedCharacters.length > 800)
  console.warn(
    `[fonts] 文案用到 ${usedCharacters.length} 個字，字型可能無法只下載用到的部分，請檢查 _nuxt/fonts 的大小。`,
  );
const ascii = String.fromCharCode(
  ...Array.from({ length: 95 }, (_, i) => i + 32),
);

export default defineNuxtConfig({
  runtimeConfig: { public: { supportEmail: "", siteUrl } },
  // 沒有任何頁面需要伺服器即時產生，全部在建置時輸出成靜態檔，由 CDN 就近回應。
  // 呼吸練習頁的連結帶有 ?minutes=，爬連結時找不到，所以另外列出
  nitro: {
    prerender: {
      crawlLinks: true,
      routes: [
        "/",
        ...BREATHING_TECHNIQUES.map(
          ({ id }) => "/find-peace/" + id + "/breathing",
        ),
      ],
    },
  },
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  // 中文字型被切成 100 多段 unicode-range，@font-face 規則較大。
  // 預設會被內嵌進每一頁的 HTML，關閉後改放在可長期快取的 CSS 檔，只需下載一次
  features: {
    inlineStyles: false,
  },
  modules: ["@nuxt/fonts"],
  // Tailwind 4：設計變數寫在 app/assets/css/tailwind.css 的 @theme，不再需要 tailwind.config.ts
  vite: {
    plugins: [tailwindcss()],
    // 打包後的程式會去掉套件的授權聲明，另外輸出成一份清單給 /licenses 頁面顯示
    $client: { build: { license: { fileName: "_nuxt/licenses.json" } } },
  },
  app: {
    head: {
      viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
      title: "健康生活 OFFWORK APP",
      htmlAttrs: {
        lang: "zh-Hant",
      },
      link: [
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      ],
      meta: [
        { name: "theme-color", content: "#29292d" },
        {
          name: "description",
          content: `丟掉煩惱，讓腦袋準時下班。用 OFFWORK 啟動你的下班人生。`,
        },
        {
          property: "og:title",
          content: "健康生活 OFFWORK APP",
        },
        {
          property: "og:description",
          content: `丟掉煩惱，讓腦袋準時下班。用 OFFWORK 啟動你的下班人生。`,
        },
        { property: "og:image", content: ogImage },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "675" },
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "zh_TW" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: ogImage },
      ],
    },
  },

  // 字型於建置時下載並自架（不會在執行期連到 Google），
  // 由 CSS 內的 font-family 宣告自動偵測並產生 @font-face
  fonts: {
    families: [
      {
        name: "Noto Sans TC",
        provider: "google",
        fallbacks: [],
        weights: ["400 700"],
        styles: ["normal"],
        providerOptions: {
          google: {
            experimental: {
              glyphs: [ascii + usedCharacters],
            },
          },
        },
      },
    ],
  },

  css: [
    "~/assets/css/tailwind.css",
    "~/assets/css/global.css",
    "~/assets/css/native.css",
  ],
});
