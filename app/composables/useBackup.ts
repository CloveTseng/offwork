import { Capacitor } from "@capacitor/core";
import { exportFile, removeBackupFiles } from "~/lib/backupFile";
import { nativePermission } from "~/lib/nativePermission";
import { canNotify } from "~/lib/webReminders";
import type { Backup } from "~/utils/backup";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** 匯出、匯入與清除這台裝置上的所有紀錄和設定 */
export function useBackup() {
  const { list: journal, load: loadJournal, insert, reset } = useJournal();
  const { records: practice, load: loadPractice } = usePracticeRecords();
  const bedtime = useState<Date | null>("bedtime", () => null);
  const drafts = [useJournalDrafts("mood"), useJournalDrafts("sleep")];
  // 另一個分頁可能剛存了新的紀錄，動手前先重讀
  function refresh() {
    loadJournal();
    loadPractice();
  }

  /** 使用者取消時回傳 false */
  function exportAll() {
    refresh();
    const now = new Date();
    return exportFile(
      `offwork-backup-${toDateParam(now)}.json`,
      createBackup(journal.value, practice.value, now),
    );
  }

  /** 讀取選到的檔案；不能用時回傳要給使用者看的原因 */
  async function readFile(file: File) {
    if (file.size > MAX_FILE_BYTES)
      return "這個檔案太大，不像 OFFWORK 的備份。";
    try {
      return parseBackup(await file.text());
    } catch {
      return "讀不到這個檔案，請再選一次。";
    }
  }

  function plan(backup: Backup) {
    refresh();
    return planImport(backup, journal.value, practice.value);
  }

  /** 空間不夠時什麼都不寫，回傳 null */
  async function importAll(backup: Backup) {
    const result = plan(backup);
    const values: Record<string, string> = { ...result.settings };
    if (result.practice.length)
      values[PRACTICE_RECORDS_KEY] = JSON.stringify(
        [...practice.value, ...result.practice].sort(
          (a, b) => a.startedAt - b.startedAt,
        ),
      );
    if (!insert(result.entries, values)) return null;
    loadPractice();
    const isBlocked = result.settings.reminders
      ? await turnOnReminders()
      : false;
    return { ...result, isBlocked };
  }

  /**
   * App 第一次匯入提醒時還沒有通知權限，要先問。網頁版由通知頁詢問。
   * 回傳通知是不是還不能用
   */
  async function turnOnReminders() {
    let isBlocked = false;
    const isOn = readReminders().some((r) => r.isNotify);
    if (isOn && !Capacitor.isNativePlatform())
      isBlocked = !canNotify() || Notification.permission !== "granted";
    else if (isOn)
      try {
        isBlocked = !(await nativePermission(true));
      } catch {
        isBlocked = true;
      }
    announceReminders();
    return isBlocked;
  }

  async function clearAll() {
    const cleared = [deviceStore.clear(), sessionStore.clear()];
    reset();
    loadPractice();
    bedtime.value = null;
    for (const draft of drafts) draft.value = {};
    markDraftsCleared();
    announceReminders();
    await Promise.all([...cleared, removeBackupFiles()]);
  }

  return { journal, practice, exportAll, readFile, plan, importAll, clearAll };
}
