# OFFWORK 上架準備

## App Store Connect 繁體中文草稿

- 名稱　OFFWORK
- 副標題　下班放鬆、心情日記與睡眠紀錄
- 類別建議　健康與健身
- 關鍵字　呼吸,冥想,紓壓,減壓,壓力,情緒,正念,計時,提醒,腹式呼吸,方格呼吸,身體掃描,大吼,上班族
- 宣傳文字　下班了，腦袋還在開會？挑一段呼吸練習，或花幾分鐘，寫下今天最想記得的事。

### 描述

通勤回家、剛走進家門，或是睡前還在想工作的時候，打開 OFFWORK，選一個適合現在的練習。

跟著畫面吸氣、吐氣，試試腹式呼吸或方格呼吸。想安靜一下，就選一段冥想。想大吼一聲，也可以打開麥克風看看估算音量。關掉麥克風一樣能計時。

記下今天的心情，標上原因，留幾句話給自己。隔天起床再補上入睡和起床時間，看看最近七天睡了多久、心情有什麼變化。

你可以自己選擇哪幾天收到下班和睡眠提醒。免註冊，紀錄留在這台裝置上。換手機前先匯出備份，到新手機匯入就能接著記。

### 審查備註草稿

No account is required. From Home, tap 記錄心情 to add a mood or 睡眠 to log sleep. Tap 下班儀式 to explore exercises. Microphone access is optional for the shouting timer. Sound levels are estimated on device. No recordings are saved or uploaded. To test local notifications, open 我的 → 通知, select today and a time a few minutes ahead, enable reminders, allow notifications and put the app in the background. To export, import or erase all data, open 我的 → 資料備份.

## 公開頁面與聯絡方式

先確認網域由發行者管理，再用未登入的瀏覽器開啟下列候選網址。若換網域，請同步更新 App Store Connect。

- 支援頁 https://offwork.clovetseng.dev/support
- 隱私權政策 https://offwork.clovetseng.dev/privacy

在網站部署環境和製作手機版的終端機設定 `NUXT_PUBLIC_SUPPORT_EMAIL`，使用有人收信、可以公開的客服信箱。重新部署網站並重新執行 `npm run ios:sync`，確認兩頁都能點選寄信。未設定時會隱藏聯絡欄，送審前要補好並試寄。另在 App Store Connect 填寫 Apple 審查人員聯絡資料。參考 [Apple 審查指南 1.5](https://developer.apple.com/app-store/review/guidelines/)。

## 在 Mac 上接手

目前以 iPhone 直向、iOS 16.4 以上為目標（Tailwind CSS 4 需要 Safari 16.4 以上）。先依 [Capacitor 8 環境說明](https://capacitorjs.com/docs/v8/ios) 和 [Apple 提交要求](https://developer.apple.com/news/upcoming-requirements/) 確認工具版本，使用 Xcode 26 與 iOS 26 SDK 或更新版本。

```sh
npm ci
npm run ios:sync
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination 'generic/platform=iOS Simulator' -configuration Debug CODE_SIGNING_ALLOWED=NO build
npm run ios:open
```

- [ ] 第一次解析套件後，把 `ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved` 提交進版本控制，之後每台 Mac 才會用同樣的原生套件版本。
- [ ] 確認 Swift Package Manager 可解析 SQLite、App、Local Notifications、Keep Awake、Filesystem 和 Share。在 Signing & Capabilities 選 Team，確認能註冊沿用的 `dev.clovetseng.offwork`。若需更名，先核對 Android 識別碼，分開設定 iOS 的 Bundle ID，並與 App Store Connect 核對。確認版本 1.0.0，每次重新上傳都要遞增 build。
- [ ] 用小螢幕和有動態島的 iPhone 測試頂端、底部、鍵盤與深色啟動畫面。開飛航模式冷啟動，新增、編輯、刪除心情和跨夜睡眠，強制關閉後重開確認資料。測試冥想切背景、拒絕麥克風、收音中離開頁面。把自動鎖定設成 30 秒，確認呼吸和冥想途中螢幕不會關掉，並在靜音模式下確認冥想提示音有沒有出來。
- [ ] 在「我的 → 資料備份」匯出，存到「檔案」App，清除全部資料後再匯入，確認紀錄、目標和提醒都回來。換一支沒允許過通知的手機匯入開啟中的提醒，確認會先詢問通知權限。
- [ ] 實測拒絕通知、改時間、取消、跨時區和鎖定畫面提醒，確認提醒有聲音。完全關閉 App 後點通知，確認下班與睡眠各自開到正確頁面。
- [ ] Archive 後產生 Privacy Report，核對主程式及各 SDK 的隱私清單、必要 API 理由與實際網路流量。依[資料收集定義](https://developer.apple.com/app-store/app-privacy-details/)填答，另查客服信件處理方式。SQLite 未啟用資料庫加密，仍須核對 SQLCipher 是否連結，依[出口合規說明](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)判定是否需文件。
- [ ] 確認名稱、圖像、字型和音效的發行權，填寫年齡分級、版權、定價和地區。用正式版本依[截圖規格](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)重拍首頁、心情、睡眠、呼吸、冥想和我的，使用示範資料。
- [ ] 在 Organizer 執行 Validate App，確認簽署和發行帳號後再上傳 TestFlight。完成實機回歸測試、公開頁面與聯絡方式檢查後才送審。

## 上架 Google Play

需要 JDK 21 和 Android SDK 36。第一次上架前先產生上傳金鑰，檔案和密碼要另外備份，遺失時只能向 Google 申請重設。

```sh
keytool -genkeypair -v -keystore android/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

在 `android/keystore.properties` 寫入下面四行。這個檔案和 `.jks` 都已設定不進版本控制，不要提交，也不要貼到 issue 或 PR。

```properties
storeFile=upload.jks
storePassword=
keyAlias=upload
keyPassword=
```

產生要上傳的檔案，輸出在 `android/app/build/outputs/bundle/release/app-release.aab`。沒有 `keystore.properties` 時也會編譯，但檔案沒有簽署，Google Play 不會接受。

```sh
npm ci
npm run android:sync
cd android
./gradlew bundleRelease
```

- [ ] 每次上傳前遞增 `android/app/build.gradle` 的 `versionCode`，`versionName` 和 iOS 版本一致。
- [ ] 使用 Play 應用程式簽署。先發布到內部測試，從 Play 商店安裝後再測。
- [ ] 「資料安全性」表單依實際流量填寫：紀錄只存在手機上，沒有帳號、廣告或分析工具，麥克風只在手機上估算音量。隱私權政策使用上方網址，並說明麥克風用途。
- [ ] 用 Android 7、13 和最新版各測一次。確認狀態列與底部手勢列不擋內容、返回鍵會先關視窗、在首頁會離開 App。WebView 低於 111 時要看到更新說明。
- [ ] 允許通知後鎖定螢幕，連續兩週確認同一個提醒都會響。在提醒時間剛過、通知還沒出現時打開 App，確認那次提醒仍會送達。
- [ ] 重開機、換時區後再打開 App，確認提醒時間正確。
- [ ] 匯出備份、清除全部資料再匯入，確認內容都回來。
- [ ] 用正式版本拍攝截圖，填寫內容分級、目標年齡層和健康類應用程式聲明。
