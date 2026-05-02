import { apiRequest } from "@/lib/api/client";

export type DevicePushTokenRegistration = {
  token: string;
  provider: "fcm" | "apns";
  platform: "android" | "ios";
  device_name?: string | null;
};

export function registerDevicePushToken(accessToken: string, input: DevicePushTokenRegistration) {
  return apiRequest<{ message?: string }>("/v1/notifications/device-tokens", {
    method: "POST",
    accessToken,
    body: input
  });
}
