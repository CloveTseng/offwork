import type { JournalEntry } from "~/utils/journal";

export interface JournalDraft {
  item: JournalEntry;
  /** 打開時的內容，用來判斷有沒有改過 */
  original: string;
  editing: boolean;
  /** 按「我醒了」帶進來的就寢時間，存好後要清除 */
  bedtime: number | null;
}

/** 寫到一半的紀錄，每一筆各留各的，離開頁面再回來還在 */
export function useJournalDrafts(kind: JournalEntry["kind"]) {
  return useState<Record<string, JournalDraft>>(
    "journalDrafts:" + kind,
    () => ({}),
  );
}

/** 清除全部資料時，草稿也要一起清掉 */
export function useClearDrafts() {
  const drafts = [useJournalDrafts("mood"), useJournalDrafts("sleep")];
  return () => {
    for (const draft of drafts) draft.value = {};
  };
}
