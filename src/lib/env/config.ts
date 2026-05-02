function removeTrailingSlash(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const rawWebUrl = process.env.EXPO_PUBLIC_WEB_URL?.trim();

export const env = {
  apiBaseUrl: rawApiUrl ? removeTrailingSlash(rawApiUrl) : "http://localhost:4000",
  webBaseUrl: rawWebUrl ? removeTrailingSlash(rawWebUrl) : "http://localhost:3000",
  firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() ?? "",
  firebaseAuthDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? "",
  firebaseProjectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? "",
  firebaseStorageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ?? "",
  firebaseMessagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? "",
  firebaseAppId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() ?? "",
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? "",
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? "",
  googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() ?? ""
};
