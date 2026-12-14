import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "dev.clovetseng.offwork",
  appName: "OFFWORK",
  webDir: ".output/public",
  ios: { contentInset: "never", backgroundColor: "#29292D" },
  plugins: {
    CapacitorSQLite: {
      iosDatabaseLocation: "Library/CapacitorDatabase",
      iosIsEncryption: false,
    },
    LocalNotifications: {
      smallIcon: "offwork_notification",
      iconColor: "#A4CD44",
    },
  },
  android: { allowMixedContent: false },
};
export default config;
