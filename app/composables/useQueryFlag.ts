/**
 * 開關狀態寫在網址參數裡（例如 /?openCeremony），從別的頁面或通知也能直接打開。
 * 用 replace 更新，開關面板不會塞滿瀏覽紀錄。
 */
export function useQueryFlag(name: string) {
  const route = useRoute();
  const router = useRouter();
  // 頁面是預先產生的，網址參數要等掛載後才能用，畫面才會和伺服器產生的一致
  const isMounted = ref(false);
  onMounted(() => {
    isMounted.value = true;
  });
  return computed({
    get: () => isMounted.value && route.query[name] !== undefined,
    set(isOn) {
      const { [name]: _, ...query } = route.query;
      void router.replace({
        query: isOn ? { ...query, [name]: "true" } : query,
      });
    },
  });
}
