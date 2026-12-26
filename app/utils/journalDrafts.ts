import type { JournalEntry } from "./journal";

export interface JournalDraft {
  item: JournalEntry;
  /** 輸入到一半、還沒按「加入」的關鍵字 */
  customTag: string;
  /** 打開時的內容，用來判斷有沒有改過 */
  original: string;
  editing: boolean;
  /** 按「我醒了」帶進來的就寢時間，存好後要清除 */
  bedtime: number | null;
}
export type JournalDrafts = Record<string, JournalDraft>;

export const isWritten = ({ item, original, customTag }: JournalDraft) =>
  original !== JSON.stringify(item) || customTag.trim() !== "";

/** 只留下真的改過的草稿 */
export const writtenDrafts = (drafts: JournalDrafts): JournalDrafts =>
  Object.fromEntries(
    Object.entries(drafts).filter(([, draft]) => isWritten(draft)),
  );

function isDraft(
  value: unknown,
  kind: JournalEntry["kind"],
): value is JournalDraft {
  const draft = value as Partial<JournalDraft> | null;
  const item = draft?.item as Partial<JournalEntry> | null | undefined;
  // 草稿還沒填完，不能用 validEntry 檢查，只確認表單用得到的欄位型別正確
  return (
    !!draft &&
    !!item &&
    item.kind === kind &&
    [item.id, item.date, item.time, item.note].every(
      (text) => typeof text === "string",
    ) &&
    (kind === "mood" || typeof item.bed === "string") &&
    typeof item.score === "number" &&
    Array.isArray(item.tags) &&
    item.tags.every((tag) => typeof tag === "string") &&
    typeof draft.customTag === "string" &&
    typeof draft.original === "string" &&
    typeof draft.editing === "boolean" &&
    (draft.bedtime === null || typeof draft.bedtime === "number")
  );
}

/** 讀回存起來的草稿，格式不對的略過 */
export function parseDrafts(
  saved: unknown,
  kind: JournalEntry["kind"],
): JournalDrafts {
  if (!saved || typeof saved !== "object") return {};
  return Object.fromEntries(
    Object.entries(saved).filter(([, draft]) => isDraft(draft, kind)),
  );
}
