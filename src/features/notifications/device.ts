import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { registerDevicePushToken } from "@/features/notifications/api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

export async function registerCurrentDeviceForNotifications(accessToken: string) {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    throw new Error("Push notifications are only available on iOS and Android.");
  }

  if (!Device.isDevice) {
    throw new Error("Use a physical device to register for push notifications.");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Eventy",
      importance: Notifications.AndroidImportance.DEFAULT
    });
  }

  const currentPermissions = await Notifications.getPermissionsAsync();
  const finalPermissions = currentPermissions.granted
    ? currentPermissions
    : await Notifications.requestPermissionsAsync();

  if (!finalPermissions.granted) {
    throw new Error("Notification permission was not granted.");
  }

  const deviceToken = await Notifications.getDevicePushTokenAsync();
  if (typeof deviceToken.data !== "string") {
    throw new Error("This device did not return a native push token.");
  }

  const provider = Platform.OS === "android" ? "fcm" : "apns";
  const response = await registerDevicePushToken(accessToken, {
    token: deviceToken.data,
    provider,
    platform: Platform.OS,
    device_name: Device.deviceName ?? Device.modelName ?? null
  });

  return response.message ?? "Notifications are enabled for this device.";
}
