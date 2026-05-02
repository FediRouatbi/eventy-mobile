import { apiRequest } from "@/lib/api/client";

export type Profile = {
  id: string;
  name: string;
  email: string;
  role: "user" | "organizer_admin" | "super_admin";
  organizer_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthResult = {
  access_token: string;
  access_expires_at: string;
  refresh_token: string;
  refresh_expires_at: string;
  user: Profile;
};

type EmailAvailabilityResult = {
  available: boolean;
};

export function loginWithFirebase(input: { id_token: string; platform: "android" | "ios" | "web" }) {
  return apiRequest<AuthResult>("/v1/auth/firebase/login", {
    method: "POST",
    body: input
  });
}

export function checkEmailAvailability(input: { email: string }) {
  return apiRequest<EmailAvailabilityResult>("/v1/auth/firebase/email-availability", {
    method: "POST",
    body: input
  });
}

export function refreshWithToken(refreshToken: string) {
  return apiRequest<AuthResult>("/v1/auth/refresh", {
    method: "POST",
    body: {
      refresh_token: refreshToken
    }
  });
}

export function fetchMe(accessToken: string) {
  return apiRequest<Profile>("/v1/users/me", {
    method: "GET",
    accessToken
  });
}

export function updateMe(accessToken: string, input: { name: string; email: string }) {
  return apiRequest<Profile>("/v1/users/me", {
    method: "PATCH",
    accessToken,
    body: input
  });
}

export function logoutWithToken(refreshToken?: string) {
  return apiRequest<void>("/v1/auth/logout", {
    method: "POST",
    body: refreshToken
      ? {
          refresh_token: refreshToken
        }
      : undefined
  });
}
