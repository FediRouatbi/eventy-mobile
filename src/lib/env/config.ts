function removeTrailingSlash(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const env = {
  apiBaseUrl: rawApiUrl ? removeTrailingSlash(rawApiUrl) : "http://localhost:4000"
};
