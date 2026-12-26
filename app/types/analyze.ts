/** 分析頁的一張圖卡 */
export interface AnalyzeItem {
  title: string;
  url: string;
  comment: string;
  /** 數字，或量不到時的 "--" */
  data?: number | string;
  unit?: string;
  chart?:
    | { type: "doughnut"; percentage: number }
    | { type: "progress"; level: number }
    | { type: "bubble"; keywords: { word: string; count: number }[] };
  /** 沒設定就不顯示「尚可」或「過多」 */
  isUpStandard?: boolean;
}
