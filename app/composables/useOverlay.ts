import type { Ref } from "vue";

type Layer = { close: () => void };
// 目前開著的視窗，最後一個在最上層。只在瀏覽器端寫入。
const layers: Layer[] = [];

const pageContent = () => document.querySelector<HTMLElement>(".app-content");
function onKeydown(event: KeyboardEvent) {
  // Android 的返回鍵也會轉成 Escape（見 plugins/native.client.ts）
  if (event.key === "Escape") layers.at(-1)?.close();
}

/**
 * Bottom Sheet 與 Modal 共用的行為：開啟時把焦點移進視窗、鎖住後方頁面，
 * 按 Escape 只關最上層，關閉後焦點回到原本的按鈕。
 *
 * 不用原生 <dialog>：它會畫在瀏覽器最上層，桌面預覽時會超出手機外框。
 */
export function useOverlay(
  isOpen: () => boolean,
  panel: Ref<HTMLElement | null>,
  close: () => void,
) {
  const layer: Layer = { close };
  let trigger: Element | null = null;

  function enter() {
    trigger = document.activeElement;
    if (!layers.length) window.addEventListener("keydown", onKeydown);
    layers.push(layer);
    const content = pageContent();
    if (content) content.inert = true;
    panel.value?.focus({ preventScroll: true });
  }
  function leave() {
    const index = layers.indexOf(layer);
    if (index < 0) return;
    layers.splice(index, 1);
    if (layers.length) return;
    window.removeEventListener("keydown", onKeydown);
    const content = pageContent();
    if (content) content.inert = false;
    if (trigger instanceof HTMLElement && trigger.isConnected)
      trigger.focus({ preventScroll: true });
  }

  onMounted(() => {
    watch(
      isOpen,
      async (open) => {
        if (!open) return leave();
        await nextTick();
        if (isOpen()) enter();
      },
      { immediate: true, flush: "post" },
    );
  });
  onUnmounted(leave);
}
