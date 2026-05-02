import { initializeApp, getApps } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  createUserWithEmailAndPassword,
  type User
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

import { env } from "@/lib/env/config";

const firebaseConfig = {
  apiKey: env.firebaseApiKey,
  authDomain: env.firebaseAuthDomain,
  projectId: env.firebaseProjectId,
  storageBucket: env.firebaseStorageBucket,
  messagingSenderId: env.firebaseMessagingSenderId,
  appId: env.firebaseAppId
};

const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const reactNativeAuthModule =
  Platform.OS === "web" ? null : (require("@firebase/auth") as Record<string, unknown>);
const initializeReactNativeAuth =
  reactNativeAuthModule?.initializeAuth as
    | ((app: typeof firebaseApp, deps?: { persistence?: unknown }) => ReturnType<typeof getAuth>)
    | undefined;
const getReactNativePersistence =
  reactNativeAuthModule?.getReactNativePersistence as
    | ((storage: typeof AsyncStorage) => unknown)
    | undefined;

export const firebaseAuth =
  Platform.OS === "web"
    ? getAuth(firebaseApp)
    : (() => {
        try {
          if (!initializeReactNativeAuth || !getReactNativePersistence) {
            return getAuth(firebaseApp);
          }

          return initializeReactNativeAuth(firebaseApp, {
            persistence: getReactNativePersistence(AsyncStorage)
          });
        } catch {
          return getAuth(firebaseApp);
        }
      })();

export function subscribeToFirebaseAuth(listener: (user: User | null) => void) {
  return onAuthStateChanged(firebaseAuth, listener);
}

export function isPasswordProviderUser(user: User | null) {
  if (!user) {
    return false;
  }

  return user.providerData.some((provider) => provider.providerId === "password");
}

export async function signInToFirebaseWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return credential.user;
}

export async function signInToFirebaseWithGoogleIdToken(idToken: string) {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(firebaseAuth, credential);
  return result.user;
}

export async function createFirebaseUser(name: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);

  if (name.trim()) {
    await updateProfile(credential.user, {
      displayName: name.trim()
    });
  }

  return credential.user;
}

export async function sendFirebaseEmailVerification(user: User) {
  await sendEmailVerification(user);
}

export async function sendFirebasePasswordReset(email: string) {
  await sendPasswordResetEmail(firebaseAuth, email.trim());
}

export async function getFirebaseIDToken(user: User) {
  return user.getIdToken(true);
}

export async function updateFirebasePassword(currentPassword: string, nextPassword: string) {
  const user = firebaseAuth.currentUser;
  if (!user || !user.email) {
    throw new Error("Sign in again before changing your password.");
  }

  if (!isPasswordProviderUser(user)) {
    throw new Error("This account uses Google sign-in. Password changes are not available here.");
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, nextPassword);
}

export async function signOutFromFirebase() {
  await signOut(firebaseAuth);
}
