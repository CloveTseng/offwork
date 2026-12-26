import { Capacitor } from "@capacitor/core";
const folder = "backup";
// App 內建的瀏覽器不能直接下載檔案，先寫進暫存資料夾，再交給系統的分享選單
async function shareFile(name: string, text: string) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);
  await removeBackupFiles();
  const { uri } = await Filesystem.writeFile({
    path: folder + "/" + name,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true,
  });
  try {
    await Share.share({ files: [uri], dialogTitle: "匯出備份" });
    return true;
  } catch (error) {
    if (/cancel/i.test(String((error as Error)?.message))) return false;
    throw error;
  }
}
export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // 太早收回網址，Safari 會來不及下載
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

/** 把備份交給使用者；在分享選單按取消時回傳 false */
export async function exportFile(name: string, text: string) {
  return Capacitor.isNativePlatform()
    ? shareFile(name, text)
    : downloadFile(name, text, "application/json");
}

/**
 * 刪掉 App 暫存資料夾裡的備份。分享當下不能刪，接收的 App 可能還在讀，
 * 所以留到下次匯出或清除資料時再刪。
 */
export async function removeBackupFiles() {
  if (!Capacitor.isNativePlatform()) return;
  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  await Filesystem.rmdir({
    path: folder,
    directory: Directory.Cache,
    recursive: true,
  }).catch(() => {
    // 還沒匯出過，資料夾不存在
  });
}
