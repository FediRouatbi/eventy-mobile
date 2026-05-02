import * as SecureStore from "expo-secure-store";

const RESERVATION_STORAGE_KEY = "eventy-mobile.active-reservation";

export type ReservationSnapshot = {
  reservation_id: string;
  reservation_token: string;
  expires_at?: string;
};

function isExpired(expiresAt?: string) {
  if (!expiresAt) {
    return false;
  }

  const expiryTime = new Date(expiresAt).getTime();
  return Number.isNaN(expiryTime) || expiryTime <= Date.now();
}

export async function readReservationSnapshot() {
  const raw = await SecureStore.getItemAsync(RESERVATION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as ReservationSnapshot;
    if (!parsed?.reservation_id || !parsed?.reservation_token) {
      return null;
    }

    if (isExpired(parsed.expires_at)) {
      await clearReservationSnapshot();
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function writeReservationSnapshot(value: ReservationSnapshot) {
  await SecureStore.setItemAsync(RESERVATION_STORAGE_KEY, JSON.stringify(value));
}

export async function clearReservationSnapshot() {
  await SecureStore.deleteItemAsync(RESERVATION_STORAGE_KEY);
}
