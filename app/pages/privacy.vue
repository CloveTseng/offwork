<script setup lang="ts">
definePageMeta({
  header: { title: "隱私權政策", backTo: "/my", usePrevious: true },
});
useSeoMeta({ title: "隱私權政策 | OFFWORK" });
</script>
<template>
  <main class="space-y-5 px-5 pt-4 pb-12 leading-7 text-neutral-200">
    <p class="text-sm text-neutral-300">OFFWORK ・ 2026 年 12 月 26 日更新</p>
    <p>
      使用 OFFWORK
      不需要帳號。我們不會把你的心情、睡眠、練習紀錄或筆記傳到開發者的伺服器，也不會用這些資料投放廣告。
    </p>
    <section>
      <h2>資料存在哪裡？</h2>
      網頁版把紀錄、目標和提醒設定存在目前的瀏覽器。手機 App 使用裝置內的 SQLite
      資料庫，寫入前會短暫存放在內建瀏覽器。資料沒有另外加密，能解鎖裝置的人可能看得到。系統備份可能保留副本。
    </section>
    <section>
      <h2>匯出的備份檔</h2>
      在「我的 → 資料備份」匯出時，OFFWORK
      會把紀錄、筆記和設定存成一個沒有加密的檔案，由你決定存到哪裡或傳給誰，檔案不會傳給我們。手機
      App
      會在暫存資料夾留一份，下次匯出或清除全部資料時刪除。匯入時只在裝置上讀取你選的檔案。
    </section>
    <section>
      <h2>麥克風和通知</h2>
      點選大吼練習的麥克風按鈕後，OFFWORK
      才會要求使用麥克風。音訊只用來即時計算音量，不會儲存或上傳錄音。練習會留下時間、時長和估算最高音量。拒絕授權也能使用計時和動畫。<br />網頁版的提醒由瀏覽器在網頁開著時顯示。加入行事曆時，只會在裝置上產生一個檔案，由你決定加到哪個行事曆。手機版的提醒由裝置排程，通知可能顯示在鎖定畫面。你可以在系統設定中關閉通知或麥克風權限。
    </section>
    <section>
      <h2>保留與刪除</h2>
      練習紀錄最多保留 2,000
      筆。心情、睡眠、呼吸和冥想紀錄可在各自頁面逐筆刪除。要全部刪除，到「我的 →
      資料備份」點「清除全部資料」，或清除瀏覽器的網站資料、刪除手機
      App。已經匯出的備份檔要自己刪。網頁版和手機版不會互相同步。
    </section>
    <section>
      <h2>網站與外部連結</h2>
      開啟網頁版時，網站代管服務會接收網路位址和網頁請求。這類請求不包含你填寫的筆記。若主動寄信詢問問題，收件者會收到你的信箱與來信內容。
    </section>
    <SupportContact /><NuxtLink class="block text-primary" to="/support"
      >使用說明與支援 ›</NuxtLink
    >
  </main>
</template>
<style scoped>
h2 {
  font-size: 18px;
  color: white;
  font-weight: bold;
  margin-bottom: 6px;
}
</style>
