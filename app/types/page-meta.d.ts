import type { RouteLocationRaw } from "vue-router";

declare module "nuxt/app" {
  interface PageMeta {
    /** 頁面頂端的標題列；沒設定就不顯示 */
    header?: {
      title: string;
      /** 返回鍵要去的頁面；沒設定就沒有返回鍵 */
      backTo?: RouteLocationRaw;
      /** 從好幾個地方都能進來的頁面：回到剛才那一頁，沒有才去 backTo */
      usePrevious?: boolean;
    };
    /** 手機外框的版面 */
    shell?: {
      /** 設為 false 時內容區不能捲動 */
      scrollable?: boolean;
      /** 狀態列底色；沒設定時是半透明深灰 */
      statusBar?: "secondary" | "transparent";
      /** App 裡 Home 指示條那一段的底色；沒設定時是深灰 */
      bottomColor?: string;
    };
  }
}

export {};
