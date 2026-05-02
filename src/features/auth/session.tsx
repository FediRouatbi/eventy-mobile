import * as SecureStore from "expo-secure-store";
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

import {
  checkEmailAvailability,
  fetchMe,
  loginWithFirebase,
  logoutWithToken,
  Profile,
  refreshWithToken,
  updateMe
} from "@/features/auth/api";
import {
  createFirebaseUser,
  firebaseAuth,
  getFirebaseIDToken,
  isPasswordProviderUser,
  sendFirebaseEmailVerification,
  sendFirebasePasswordReset,
  signInToFirebaseWithEmail,
  signInToFirebaseWithGoogleIdToken,
  signOutFromFirebase,
  subscribeToFirebaseAuth,
  updateFirebasePassword
} from "@/features/auth/firebase";
import { signOutFromGoogleProvider } from "@/features/auth/google";

const SESSION_STORAGE_KEY = "eventy-mobile.auth-session";
const ACCESS_TOKEN_REFRESH_BUFFER_MS = 60_000;

type PersistedAuthSession = {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: Profile;
};

type AuthSession = {
  isAuthenticated: boolean;
  accessToken: string | null;
  userName: string | null;
  userEmail: string | null;
  user: Profile | null;
};

type AuthSessionContextValue = {
  session: AuthSession;
  isHydrating: boolean;
  canChangePassword: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogleIdToken: (idToken: string, platform: "android" | "ios" | "web") => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<string>;
  requestPasswordResetEmail: (email: string) => Promise<string>;
  getFreshAccessToken: () => Promise<string>;
  updateProfile: (name: string, email: string) => Promise<Profile>;
  updatePassword: (currentPassword: string, nextPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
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
      accessToken: null,
      userName: null,
      userEmail: null,
      user: null
    };
  }

  return {
    isAuthenticated: true,
    accessToken: session.accessToken,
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
  const [canChangePassword, setCanChangePassword] = useState(false);

  useEffect(() => {
    return subscribeToFirebaseAuth((user) => {
      setCanChangePassword(isPasswordProviderUser(user));
    });
  }, []);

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
    function resolvePlatform() {
      return Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "web";
    }

    async function persistAuthResult(auth: {
      access_token: string;
      access_expires_at: string;
      refresh_token: string;
      refresh_expires_at: string;
      user: Profile;
    }) {
      const nextSession: PersistedAuthSession = {
        accessToken: auth.access_token,
        accessExpiresAt: auth.access_expires_at,
        refreshToken: auth.refresh_token,
        refreshExpiresAt: auth.refresh_expires_at,
        user: auth.user
      };

      await writeStoredSession(nextSession);
      setPersisted(nextSession);

      return nextSession;
    }

    async function exchangeFirebaseSession(platform: "android" | "ios" | "web") {
      const user = firebaseAuth.currentUser;
      if (!user) {
        throw new Error("Firebase session is missing. Please try again.");
      }

      if (!user.emailVerified) {
        await sendFirebaseEmailVerification(user);
        await signOutFromFirebase();
        throw new Error("Verify your email before signing in. We sent a fresh verification link.");
      }

      const idToken = await getFirebaseIDToken(user);
      try {
        const auth = await loginWithFirebase({
          id_token: idToken,
          platform
        });

        await persistAuthResult(auth);
      } catch (error) {
        await signOutFromFirebase();
        throw error;
      }
    }

    async function getFreshAccessToken() {
      if (!persisted?.accessToken || !persisted.refreshToken) {
        throw new Error("You need to sign in again.");
      }

      if (isExpired(persisted.refreshExpiresAt)) {
        await writeStoredSession(null);
        setPersisted(null);
        throw new Error("Your session expired. Please sign in again.");
      }

      if (!shouldRefreshAccessToken(persisted.accessExpiresAt)) {
        return persisted.accessToken;
      }

      try {
        const refreshed = await refreshWithToken(persisted.refreshToken);
        const nextSession = await persistAuthResult(refreshed);
        return nextSession.accessToken;
      } catch {
        await writeStoredSession(null);
        setPersisted(null);
        throw new Error("Your session expired. Please sign in again.");
      }
    }

    return {
      session: toSessionShape(persisted),
      isHydrating,
      canChangePassword,
      signIn: async (email, password) => {
        await signInToFirebaseWithEmail(email.trim().toLowerCase(), password);
        await exchangeFirebaseSession(resolvePlatform());
      },
      signInWithGoogleIdToken: async (idToken, platform) => {
        await signInToFirebaseWithGoogleIdToken(idToken);
        await exchangeFirebaseSession(platform);
      },
      register: async (name, email, password) => {
        const normalizedEmail = email.trim().toLowerCase();
        const availability = await checkEmailAvailability({
          email: normalizedEmail
        });
        if (!availability.available) {
          throw new Error("An account with this email already exists.");
        }

        const user = await createFirebaseUser(name.trim(), normalizedEmail, password);
        await sendFirebaseEmailVerification(user);
        await signOutFromFirebase();

        return "Check your inbox and verify your email before signing in.";
      },
      requestPasswordResetEmail: async (email) => {
        const normalizedEmail = email.trim().toLowerCase();
        await sendFirebasePasswordReset(normalizedEmail);
        return "We sent a Firebase password reset email if this account exists.";
      },
      getFreshAccessToken,
      updateProfile: async (name, email) => {
        const accessToken = await getFreshAccessToken();

        const profile = await updateMe(accessToken, {
          name: name.trim(),
          email: email.trim().toLowerCase()
        });

        const nextSession: PersistedAuthSession = {
          ...(persisted as PersistedAuthSession),
          accessToken,
          user: profile
        };

        await writeStoredSession(nextSession);
        setPersisted(nextSession);

        return profile;
      },
      updatePassword: async (currentPassword, nextPassword) => {
        await updateFirebasePassword(currentPassword, nextPassword);
      },
      signOut: async () => {
        try {
          await logoutWithToken(persisted?.refreshToken);
        } catch {
          // Ignore logout failures and still clear local session.
        }

        try {
          await signOutFromGoogleProvider();
        } catch {
          // Ignore Google provider sign-out failures and still clear local session.
        }

        try {
          await signOutFromFirebase();
        } catch {
          // Ignore Firebase sign-out failures and still clear local session.
        }

        await writeStoredSession(null);
        setPersisted(null);
      }
    };
  }, [canChangePassword, isHydrating, persisted]);

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);

  if (!context) {
    throw new Error("useAuthSession must be used within AuthSessionProvider");
  }

  return context;
}
