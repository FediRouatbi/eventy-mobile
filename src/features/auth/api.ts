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

type MessageResponse = {
  message: string;
};

export function loginWithPassword(input: { email: string; password: string }) {
  return apiRequest<AuthResult>("/v1/auth/login", {
    method: "POST",
    body: input
  });
}

export function registerWithPassword(input: {
  name: string;
  email: string;
  password: string;
}) {
  return apiRequest<MessageResponse>("/v1/auth/register", {
    method: "POST",
    body: input
  });
}

export function resendRegisterOtp(input: { email: string }) {
  return apiRequest<MessageResponse>("/v1/auth/register/resend-otp", {
    method: "POST",
    body: input
  });
}

export function verifyRegisterOtp(input: { email: string; otp: string }) {
  return apiRequest<AuthResult>("/v1/auth/register/verify", {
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

export function changePassword(
  accessToken: string,
  input: { current_password: string; new_password: string }
) {
  return apiRequest<void>("/v1/auth/change-password", {
    method: "PATCH",
    accessToken,
    body: input
  });
}
