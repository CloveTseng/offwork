# <img src="public/images/home/normal-circle.webp" height="40px"/> OFFWORK APP

![OFFWORK](public/ogImage.webp)
[![Nuxt.js](https://img.shields.io/badge/Nuxt.js-4.7.1-00DC82?logo=nuxt&logoColor=white)](https://nuxt.com/)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5.48-4FC08D?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.3.5-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8.7.2-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

> 丟掉煩惱，讓腦袋準時下班

## 🎯 專案目標 (Project Goal)

本專案旨在幫助使用者「心理下班」，從工作模式平穩切換到生活狀態

`OFFWORK APP` 由 UI/UX 組成員設計，作為一套「下班儀式引導」，透過語音、書寫與互動模組，幫助使用者切斷工作連結、釋放壓力，建立可持續的「心理下班習慣」

## 👥 團隊成員 (Team Members)

- **UI/UX 設計**: UI/UX 組成員共 6 名
- **前端開發**: 前端組成員共 3 名

## 🌐 線上 Demo (Live Demo)

你可以透過以下連結查看線上 Demo 網站：

[https://offwork.clovetseng.dev/](https://offwork.clovetseng.dev/)

## ✨ 主要功能 (Features)

- **吶喊練習**: 使用者的吶喊音量會即時反應在畫面的音量計上，並記錄釋放的時長與最大分貝，達到一個視覺化的情緒釋放體驗。（分貝為瀏覽器麥克風音量的估算值；沒有麥克風或未授權時改為播放動畫）
- **平靜呼吸**: 提供四種引導式呼吸練習——平穩呼吸法、腹式呼吸法、4-7-8 呼吸、4-4-4-4 方格呼吸，依各自的吸氣／憋氣／吐氣節奏帶領使用者在壓力事件後恢復平靜。
- **冥想**: 下班放鬆、身體掃描和靜心計時三種模式，可以選時長，也能關掉開始和結束的提示音。
- **心情與睡眠紀錄**: 記下心情、關鍵字、筆記、入睡與起床時間，並顯示近七天的變化。
- **個人目標設定**: 使用者可以設定每日的呼吸練習與睡眠目標，設定會被記住；呼吸時長同時作為呼吸練習的預設時長。
- **情緒分析**: 透過圖表視覺化呈現使用者的情緒與練習數據，全部來自實際的紀錄。分析頁可以選日期看當天的心情、呼吸、大吼、睡眠和冥想，大吼另外有日／週／月／年檢視。

- **資料備份**: 把紀錄與設定匯出成檔案，再匯入到另一台裝置，也可以一次清除全部資料。網頁版和 App 的備份檔可以互通。

> 本專案沒有後端。網頁版的紀錄與設定存在瀏覽器的 localStorage，Android 和 iOS 版存在手機裡的 SQLite，換裝置、清除瀏覽資料或刪除 App 前要先匯出備份。

## 🛠️ 使用技術 (Tech Stack)

- **Frontend Framework**: [Vue3](https://vuejs.org/) | [Nuxt.js 4](https://nuxt.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Mobile**: [Capacitor](https://capacitorjs.com/)（Android、iOS）
- **Testing**: [Vitest](https://vitest.dev/) | [Playwright](https://playwright.dev/)

## 🚀 專案啟動 (Getting Started)

需要 Node.js 22.22.3 以上的 22.x、24.15 以上的 24.x，或 26 以上的版本。

1.  **安裝依賴 (Install dependencies)**:

    ```bash
    npm ci
    ```

2.  **啟動開發環境 (Run development server)**:

    ```bash
    npm run dev
    ```

3.  在瀏覽器打開 `http://localhost:3000`

## 執行測試

執行 `npm run typecheck` 檢查型別，`npm test` 跑單元測試，`npm run format` 整理格式。推送到 `main` 或開 PR 時，GitHub Actions 會跑同一套檢查，用 Chromium 和 WebKit 各跑一次瀏覽器測試，並編譯 Android 和 iOS 專案。Dependabot 每週檢查套件更新。

瀏覽器測試會啟動本機正式版，改完程式後要先重新建置。

```bash
npm run build
npx playwright install chromium
npm run test:e2e
```

Windows 已安裝 Edge 的話，可以略過 Chromium 安裝步驟，在 PowerShell 設定 `$env:PLAYWRIGHT_CHANNEL="msedge"` 再跑測試。要用 Safari 的引擎測試，先執行 `npx playwright install webkit`，再設定 `$env:PLAYWRIGHT_BROWSER="webkit"`。

## 下班後怎麼用

- **心情**　從首頁或底部的「心情」進入。一天可以記好幾次，每筆可選 5 個關鍵字，也能自己加。分析頁會統計心情和關鍵字，筆記只在紀錄頁顯示。
- **睡眠**　睡前點「準備睡了」，隔天點「我醒了」，確認實際入睡時間和睡眠品質再儲存。也可以手動補登。跨夜睡眠算在起床那天，午睡會一起加總。
- **冥想**　從下班儀式或「找回平靜」進入。下班放鬆和身體掃描有文字引導，靜心計時只顯示倒數。切到背景會暫停，提早結束可以選擇保留或捨棄。

- **備份**　到「我的 → 資料備份」匯出。匯入只會加入裝置上沒有的紀錄，已有的紀錄和設定不會改變。備份是沒有加密的 JSON 檔，格式寫在 `app/utils/backup.ts`。

紀錄、筆記、目標和提醒設定都留在目前的瀏覽器，清除網站資料後就會消失。共用裝置上的其他使用者也能看到這些內容。網頁版開著時會用瀏覽器通知提醒，也能把提醒匯出成行事曆檔（.ics），關掉網頁後由行事曆提醒。手機版可在授權後發送本機通知。

呼吸、冥想和大吼進行中會讓螢幕保持亮著，暫停或結束後恢復原本的自動鎖定。

## Android 版

使用 Capacitor 8、JDK 21 和 Android SDK 36。在 Windows 安裝建置工具並設定 JAVA_HOME、ANDROID_HOME 後，在專案根目錄執行

```powershell
npm ci
npm run android:debug
```

測試版輸出到 `android/app/build/outputs/apk/debug/app-debug.apk`。`android:debug` 只能在 Windows 上用，macOS 和 Linux 請改成先執行 `npm run android:sync`，再到 `android` 資料夾執行 `./gradlew assembleDebug`。若只要更新 Android 專案的網頁資產與外掛，執行 `npm run android:sync`。一般網頁部署仍使用 `npm run build`。

Android 版把紀錄和設定存入本機 SQLite，沒有另外加密。寫入完成前會暫存在 WebView，啟動時會重試未完成的寫入。啟動時會搬移同一個 WebView 內的舊資料。手機瀏覽器和 App 的資料彼此獨立。解除安裝會移除本機資料，系統的雲端備份也已關閉，要保留請先匯出。

在「我的 → 通知」選擇時間與星期，啟用時允許通知。未選星期就不排程。省電模式可能延後送達。點睡眠通知會開啟睡眠頁，點下班通知則開啟下班儀式。

## iOS

執行 `npm run ios:sync` 產生靜態頁面並同步到 iOS 專案。Mac 上再執行 `npm run ios:open` 開啟 Xcode。iOS 與 Android 共用本機 SQLite 和通知邏輯，網頁版仍使用瀏覽器儲存空間。

[兩個平台的上架文案、客服信箱設定與實機測試清單](APP_STORE.md)
