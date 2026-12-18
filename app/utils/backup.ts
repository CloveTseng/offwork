import { deviceStore } from "./storage";
import { parseBreathingMinutes } from "./breathing";
import { journalRange, validEntry, type JournalEntry } from "./journal";
import { parseMeditationSettings } from "./meditation";
import {
  isPracticeRecord,
  MAX_RECORDS,
  type PracticeRecord,
} from "./practiceRecords";
import { parseReminders } from "./reminders";
import { parseSleepTarget } from "./sleep";

// 備份檔是一份 JSON，網頁版和 App 共用同一種格式。
// 「準備睡了」按下的時間只在當晚有用，不放進備份。

/** 格式有不相容的變動時加一，舊版 App 才會請使用者先更新 */
export const BACKUP_VERSION = 1;

const settingParsers = {
  sleepTarget: parseSleepTarget,
  breathingTargetMinutes: parseBreathingMinutes,
  meditationSettings: parseMeditationSettings,
  reminders: parseReminders,
};
export type SettingKey = keyof typeof settingParsers;
export const SETTING_NAMES: Record<SettingKey, string> = {
  sleepTarget: "睡眠目標",
  breathingTargetMinutes: "呼吸時長",
  meditationSettings: "冥想設定",
  reminders: "提醒",
};
const settingKeys = Object.keys(settingParsers) as SettingKey[];

export interface Backup {
  /** 匯出時間；檔案裡沒有或看不懂時為 null */
  exportedAt: Date | null;
  journal: JournalEntry[];
  practice: PracticeRecord[];
  settings: Partial<Record<SettingKey, unknown>>;
  /** 格式不對、不會匯入的筆數 */
  invalid: number;
}

/** 這台裝置存過的設定；沒動過的不列出來，匯入時才不會蓋掉新裝置的選擇 */
function savedSettings() {
  const result: Backup["settings"] = {};
  for (const key of settingKeys) {
    const value = settingParsers[key](deviceStore.readJson(key));
    if (value !== null) result[key] = value;
  }
  return result;
}

export function createBackup(
  journal: JournalEntry[],
  practice: PracticeRecord[],
  exportedAt = new Date(),
) {
  return JSON.stringify(
    {
      app: "offwork",
      version: BACKUP_VERSION,
      exportedAt: exportedAt.toISOString(),
      journal,
      practice,
      settings: savedSettings(),
    },
    null,
    2,
  );
}

// 檔案可能被改過，只留下認得的欄位
function cleanEntry(entry: JournalEntry): JournalEntry {
  const { id, kind, date, time, score, tags, note, bed } = entry;
  const base = { id, kind, date, time, score, tags: [...tags], note };
  return kind === "sleep" ? { ...base, bed } : base;
}
function cleanRecord(record: PracticeRecord): PracticeRecord {
  const { type, startedAt, seconds, techniqueId, peakDb } = record;
  return {
    type,
    startedAt,
    seconds,
    ...(typeof techniqueId === "string" && { techniqueId }),
    ...(peakDb !== undefined && { peakDb }),
  };
}

/** 讀取備份檔的內容；不能用時回傳要給使用者看的原因 */
export function parseBackup(text: string): Backup | string {
  let data: Record<string, unknown> | null;
  try {
    data = JSON.parse(text);
  } catch {
    return "這個檔案讀不出內容，可能不是 OFFWORK 的備份檔，或檔案已經損壞。";
  }
  if (!data || typeof data !== "object" || data.app !== "offwork")
    return "這不是 OFFWORK 的備份檔。";
  const { version, journal, practice, settings } = data;
  if (typeof version === "number" && version > BACKUP_VERSION)
    return "這份備份來自較新的版本，請先更新 OFFWORK 再匯入。";
  if (
    version !== BACKUP_VERSION ||
    !Array.isArray(journal) ||
    !Array.isArray(practice) ||
    !settings ||
    typeof settings !== "object"
  )
    return "這份備份的內容不完整，沒有匯入任何資料。";
  const entries = journal.filter(validEntry);
  const records = practice.filter(isPracticeRecord);
  const parsed: Backup["settings"] = {};
  for (const key of settingKeys) {
    const value = settingParsers[key](Reflect.get(settings, key));
    if (value !== null) parsed[key] = value;
  }
  const exportedAt = new Date(String(data.exportedAt));
  return {
    exportedAt: Number.isFinite(exportedAt.getTime()) ? exportedAt : null,
    journal: entries.map(cleanEntry),
    practice: records.map(cleanRecord),
    settings: parsed,
    invalid:
      journal.length - entries.length + (practice.length - records.length),
  };
}

export interface ImportPlan {
  entries: JournalEntry[];
  practice: PracticeRecord[];
  /** 要寫入的設定，內容已經編碼好 */
  settings: Partial<Record<SettingKey, string>>;
  /** 這台裝置已經設定過、和備份不同而保留原樣的設定 */
  keptSettings: SettingKey[];
  /** 不會加入的筆數，依原因分開 */
  skipped: {
    existing: number;
    overlapping: number;
    /** 練習紀錄超過上限 */
    overflow: number;
    invalid: number;
  };
}

/** 算出要加入哪些內容。這台裝置已有的紀錄和設定一律不動 */
export function planImport(
  backup: Backup,
  journal: JournalEntry[],
  practice: PracticeRecord[],
): ImportPlan {
  const skipped = {
    existing: 0,
    overlapping: 0,
    overflow: 0,
    invalid: backup.invalid,
  };

  const ids = new Set(journal.map((r) => r.id));
  const sleepTime = (r: JournalEntry) => {
    const { start, end } = journalRange(r);
    return [start.getTime(), end.getTime()] as const;
  };
  const nights = journal.filter((r) => r.kind === "sleep").map(sleepTime);
  const entries = backup.journal.filter((entry) => {
    if (ids.has(entry.id)) {
      skipped.existing++;
      return false;
    }
    if (entry.kind === "sleep") {
      const [start, end] = sleepTime(entry);
      if (nights.some(([from, to]) => start < to && end > from)) {
        skipped.overlapping++;
        return false;
      }
      nights.push([start, end]);
    }
    ids.add(entry.id);
    return true;
  });

  const keyOf = (r: PracticeRecord) => r.type + r.startedAt;
  const sessions = new Set(practice.map(keyOf));
  const fresh = backup.practice.filter((record) => {
    if (sessions.has(keyOf(record))) {
      skipped.existing++;
      return false;
    }
    sessions.add(keyOf(record));
    return true;
  });
  const room = Math.max(0, MAX_RECORDS - practice.length);
  skipped.overflow = Math.max(0, fresh.length - room);

  const settings: ImportPlan["settings"] = {};
  const keptSettings: SettingKey[] = [];
  for (const key of settingKeys) {
    if (!(key in backup.settings)) continue;
    const encoded = JSON.stringify(backup.settings[key]);
    const current = settingParsers[key](deviceStore.readJson(key));
    if (current === null) settings[key] = encoded;
    else if (JSON.stringify(current) !== encoded) keptSettings.push(key);
  }

  return {
    entries,
    practice: fresh
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, room)
      .reverse(),
    settings,
    keptSettings,
    skipped,
  };
}

/** 例如「心情 3 筆、睡眠 2 筆」，沒有的種類不列 */
export function recordCountText(
  journal: JournalEntry[],
  practice: PracticeRecord[],
) {
  const moods = journal.filter((r) => r.kind === "mood").length;
  return (
    [
      ["心情", moods],
      ["睡眠", journal.length - moods],
      ["練習", practice.length],
    ] as const
  )
    .filter(([, count]) => count)
    .map(([name, count]) => `${name} ${count.toLocaleString("zh-TW")} 筆`)
    .join("、");
}

/** 會加入的內容；沒有新的內容時是空字串 */
export function importText({ entries, practice, settings }: ImportPlan) {
  return [
    recordCountText(entries, practice),
    settingKeys
      .filter((key) => key in settings)
      .map((key) => SETTING_NAMES[key])
      .join("、"),
  ]
    .filter(Boolean)
    .join("，還有");
}

/** 不會加入的內容和原因 */
export function importNotes({ skipped, keptSettings }: ImportPlan) {
  const notes: string[] = [];
  if (skipped.existing)
    notes.push(`${skipped.existing} 筆這台裝置已經有了，不會重複加入。`);
  if (skipped.overlapping)
    notes.push(`${skipped.overlapping} 筆睡眠和其他睡眠紀錄重疊，會略過。`);
  if (skipped.overflow)
    notes.push(
      `練習紀錄最多保留 ${MAX_RECORDS.toLocaleString("zh-TW")} 筆，備份裡有 ${skipped.overflow} 筆放不下。`,
    );
  if (skipped.invalid) notes.push(`${skipped.invalid} 筆格式不對，會略過。`);
  if (keptSettings.length)
    notes.push(
      `${keptSettings.map((key) => SETTING_NAMES[key]).join("、")}維持這台裝置目前的設定。`,
    );
  return notes;
}
