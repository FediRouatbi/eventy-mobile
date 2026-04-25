import * as SecureStore from "expo-secure-store";
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";

import {
  changePassword,
  fetchMe,
  loginWithPassword,
  logoutWithToken,
  Profile,
  refreshWithToken,
  registerWithPassword,
  resendRegisterOtp,
  verifyRegisterOtp
} from "@/features/auth/api";

const SESSION_STORAGE_KEY = "eventy-mobile.auth-session";
const ACCESS_TOKEN_REFRESH_BUFFER_MS = 60_000;

type PersistedAuthSession = {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: Profile;
  hasCompletedOnboarding: boolean;
};

type AuthSession = {
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  userName: string | null;
  userEmail: string | null;
  user: Profile | null;
};

type AuthSessionContextValue = {
  session: AuthSession;
  isHydrating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<string>;
  resendRegistrationOtp: (email: string) => Promise<string>;
  verifyRegistrationOtp: (email: string, otp: string) => Promise<void>;
  updatePassword: (currentPassword: string, nextPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

function getExpiryTime(value: string | null | undefined) {
  if (!value) {
    return Number.NaN;
  }

  return new Date(value).getTime();
}

function isExpired(value: string | null | undefined) {
  const expiryTime = getExpiryTime(value);
  return Number.isNaN(expiryTime) || expiryTime <= Date.now();
}

function shouldRefreshAccessToken(value: string | null | undefined) {
  const expiryTime = getExpiryTime(value);
  if (Number.isNaN(expiryTime)) {
    return true;
  }

  return expiryTime - Date.now() <= ACCESS_TOKEN_REFRESH_BUFFER_MS;
}

function toSessionShape(session: PersistedAuthSession | null): AuthSession {
  if (!session) {
    return {
      isAuthenticated: false,
      hasCompletedOnboarding: false,
      userName: null,
      userEmail: null,
      user: null
    };
  }

  return {
    isAuthenticated: true,
    hasCompletedOnboarding: session.hasCompletedOnboarding,
    userName: session.user.name,
    userEmail: session.user.email,
    user: session.user
  };
}

async function readStoredSession() {
  const raw = await SecureStore.getItemAsync(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as PersistedAuthSession;
    if (
      !parsed?.accessToken ||
      !parsed?.refreshToken ||
      !parsed?.accessExpiresAt ||
      !parsed?.refreshExpiresAt ||
      !parsed?.user
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

async function writeStoredSession(value: PersistedAuthSession | null) {
  if (!value) {
    await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
    return;
  }

  await SecureStore.setItemAsync(SESSION_STORAGE_KEY, JSON.stringify(value));
}

export function AuthSessionProvider({ children }: PropsWithChildren) {
  const [persisted, setPersisted] = useState<PersistedAuthSession | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const stored = await readStoredSession();
        if (!stored) {
          if (!cancelled) {
            setPersisted(null);
          }
          return;
        }

        if (isExpired(stored.refreshExpiresAt)) {
          await writeStoredSession(null);
          if (!cancelled) {
            setPersisted(null);
          }
          return;
        }

        let nextSession = stored;

        if (shouldRefreshAccessToken(stored.accessExpiresAt)) {
          try {
            const refreshed = await refreshWithToken(stored.refreshToken);
            nextSession = {
              ...stored,
              accessToken: refreshed.access_token,
              accessExpiresAt: refreshed.access_expires_at,
              refreshToken: refreshed.refresh_token,
              refreshExpiresAt: refreshed.refresh_expires_at,
              user: refreshed.user
            };
          } catch {
            await writeStoredSession(null);
            if (!cancelled) {
              setPersisted(null);
            }
            return;
          }
        }

        try {
          const profile = await fetchMe(nextSession.accessToken);
          nextSession = {
            ...nextSession,
            user: profile
          };
        } catch {
          // Keep last known user info if /me fails.
        }

        await writeStoredSession(nextSession);
        if (!cancelled) {
          setPersisted(nextSession);
        }
      } finally {
        if (!cancelled) {
          setIsHydrating(false);
        }
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthSessionContextValue>(() => {
    return {
      session: toSessionShape(persisted),
      isHydrating,
      signIn: async (email, password) => {
        const auth = await loginWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

        const nextSession: PersistedAuthSession = {
          accessToken: auth.access_token,
          accessExpiresAt: auth.access_expires_at,
          refreshToken: auth.refresh_token,
          refreshExpiresAt: auth.refresh_expires_at,
          user: auth.user,
          hasCompletedOnboarding: false
        };

        await writeStoredSession(nextSession);
        setPersisted(nextSession);
      },
      register: async (name, email, password) => {
        const response = await registerWithPassword({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password
        });

        return response.message;
      },
      resendRegistrationOtp: async (email) => {
        const response = await resendRegisterOtp({
          email: email.trim().toLowerCase()
        });

        return response.message;
      },
      verifyRegistrationOtp: async (email, otp) => {
        const auth = await verifyRegisterOtp({
          email: email.trim().toLowerCase(),
          otp: otp.trim()
        });

        const nextSession: PersistedAuthSession = {
          accessToken: auth.access_token,
          accessExpiresAt: auth.access_expires_at,
          refreshToken: auth.refresh_token,
          refreshExpiresAt: auth.refresh_expires_at,
          user: auth.user,
          hasCompletedOnboarding: false
        };

        await writeStoredSession(nextSession);
        setPersisted(nextSession);
      },
      updatePassword: async (currentPassword, nextPassword) => {
        if (!persisted?.accessToken) {
          throw new Error("You need to sign in again.");
        }

        await changePassword(persisted.accessToken, {
          current_password: currentPassword,
          new_password: nextPassword
        });
      },
      signOut: async () => {
        try {
          await logoutWithToken(persisted?.refreshToken);
        } catch {
          // Ignore logout failures and still clear local session.
        }

        await writeStoredSession(null);
        setPersisted(null);
      },
      completeOnboarding: async () => {
        if (!persisted) {
          return;
        }

        const nextSession: PersistedAuthSession = {
          ...persisted,
          hasCompletedOnboarding: true
        };

        await writeStoredSession(nextSession);
        setPersisted(nextSession);
      }
    };
  }, [isHydrating, persisted]);

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);

  if (!context) {
    throw new Error("useAuthSession must be used within AuthSessionProvider");
  }

  return context;
}
