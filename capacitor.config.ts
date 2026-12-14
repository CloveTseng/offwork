import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "dev.clovetseng.offwork",
  appName: "OFFWORK",
  webDir: ".output/public",
  plugins: {
    LocalNotifications: {
      smallIcon: "offwork_notification",
      iconColor: "#A4CD44",
    },
  },
  android: { allowMixedContent: false },
};
export default config;
