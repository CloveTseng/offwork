import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "dev.clovetseng.offwork",
  appName: "OFFWORK",
  webDir: ".output/public",
  ios: { contentInset: "never", backgroundColor: "#29292D" },
  plugins: {
    // 畫面一律深色，狀態列固定用淺色圖示（Capacitor 的 DARK 指深色背景）
    SystemBars: { style: "DARK", initialViewportFitValueHint: "cover" },
    CapacitorSQLite: {
      iosDatabaseLocation: "Library/CapacitorDatabase",
      iosIsEncryption: false,
      // 沒寫的話外掛預設為 true，啟動時會去建立 Keystore 金鑰，失敗就整個資料庫打不開
      androidIsEncryption: false,
    },
    LocalNotifications: {
      smallIcon: "offwork_notification",
      iconColor: "#A4CD44",
    },
  },
  // 樣式需要 Chrome 111 以上，太舊的 WebView 改顯示說明，不要讓使用者看到空白畫面
  android: { allowMixedContent: false, minWebViewVersion: 111 },
  server: { errorPath: "webview-update.html" },
};
export default config;
