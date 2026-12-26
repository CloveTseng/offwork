/**
 * 在瀏覽器裡假裝成 App：接住外掛的呼叫並回傳成功。
 * 這個函式會整段送進頁面執行，不能用到檔案裡的其他東西。
 * 呼叫過的內容依序記在 window.nativeCalls；要跨頁保留的另外放 sessionStorage。
 */
export function mockNative(os: string) {
  const calls: { method: string; options: any }[] = [];

  const listeners: Record<string, Function> = {};
  const methods = [
    "checkConnectionsConsistency",
    "createConnection",
    "open",
    "query",
    "execute",
    "executeSet",
    "run",
    "cancelAll",
    "schedule",
    "checkPermissions",
    "requestPermissions",
    "areEnabled",
    "writeFile",
    "rmdir",
    "share",
  ].map((name) => ({ name, rtype: "promise" }));
  const bridge = {
    PluginHeaders: [
      "CapacitorSQLite",
      "LocalNotifications",
      "App",
      "Filesystem",
      "Share",
    ].map((name) => ({
      name,
      methods: [...methods, { name: "addListener", rtype: "callback" }],
    })),
    nativeCallback: (_p: string, _m: string, o: any, cb: Function) => {
      listeners[o.eventName] = cb;
      return "1";
    },
    nativePromise: async (_p: string, m: string, o: any) => {
      calls.push({ method: m, options: o });
      if (m === "writeFile") return { uri: "file:///cache/" + o.path };
      if (m === "share" && Reflect.get(window, "cancelShare"))
        throw new Error("Share canceled");
      if (
        (m === "run" || m === "executeSet") &&
        Reflect.get(window, "failWrites")
      )
        throw new Error("disk I/O error");
      if (m === "executeSet")
        sessionStorage.setItem("journalSQL", JSON.stringify(o.set));
      if (m === "query" && o.statement.includes("journal_entries"))
        return { values: [] };
      if (m === "query")
        return {
          values: [{ name: "breathingTargetMinutes", content: "10" }],
        };
      if (m === "run")
        sessionStorage.setItem(
          "sqlWrite",
          (sessionStorage.getItem("sqlWrite") ?? "") + JSON.stringify(o.values),
        );
      if (m === "schedule")
        sessionStorage.setItem("scheduled", String(o.notifications.length));
      if (m === "cancelAll") sessionStorage.setItem("scheduled", "0");
      return {
        display: Reflect.get(window, "denyNotifications")
          ? "denied"
          : "granted",
        value: true,
        result: true,
        changes: { changes: 1 },
      };
    },
  };
  Object.assign(window, {
    nativeCalls: calls,
    ...(os === "ios"
      ? { webkit: { messageHandlers: { bridge: {} } } }
      : { androidBridge: {} }),
    Capacitor: bridge,
    fireSleep: () =>
      listeners.localNotificationActionPerformed!({
        notification: { extra: { screen: "sleep" } },
      }),
  });
}
