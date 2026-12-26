/** 分頁標題和分享到社群時顯示的標題，各頁只要給自己的名稱 */
export function usePageTitle(name: string) {
  const title = `${name} | 健康生活 OFFWORK APP`;
  useSeoMeta({ title, ogTitle: title });
}
