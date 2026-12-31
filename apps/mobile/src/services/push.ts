import { Platform } from "react-native";
import * as Device from "expo-device";
import { registerPushTokenApi } from "@/services/api";

/**
 * Registers the device for free Expo Push Notifications when `expo-notifications`
 * is installed and running on a physical device. Safe no-op inside web/simulators
 * or if the native module isn't bundled yet.
 */
export async function registerPushTokenIfAvailable(): Promise<void> {
  if (Platform.OS === "web" || !Device.isDevice) return;

  try {
    // Dynamic require so builds don't fail if expo-notifications isn't linked yet
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require("expo-notifications") as {
      getPermissionsAsync: () => Promise<{ status: string }>;
      requestPermissionsAsync: () => Promise<{ status: string }>;
      getExpoPushTokenAsync: () => Promise<{ data?: string }>;
      setNotificationHandler?: (handler: unknown) => void;
    };

    Notifications.setNotificationHandler?.({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") return;

    const tokenRes = await Notifications.getExpoPushTokenAsync();
    const token = tokenRes?.data;
    if (!token || !token.startsWith("ExponentPushToken[")) return;

    const platform =
      Platform.OS === "android" || Platform.OS === "ios" ? Platform.OS : "unknown";
    await registerPushTokenApi(token, platform);
  } catch {
    // Gracefully skip in environments without push capability
  }
}
