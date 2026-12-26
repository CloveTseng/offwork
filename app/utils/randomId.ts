/** 不會重複的代號。非 https 的網址沒有 randomUUID，改用亂數 */
export function randomId() {
  return (
    crypto.randomUUID?.() ??
    crypto.getRandomValues(new Uint32Array(4)).join("-")
  );
}
