import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";

import { env } from "@/lib/env/config";

WebBrowser.maybeCompleteAuthSession();

type NativeGoogleModule = typeof import("@react-native-google-signin/google-signin");

function getNativeGoogleModule(): NativeGoogleModule | null {
  try {
    return require("@react-native-google-signin/google-signin") as NativeGoogleModule;
  } catch {
    return null;
  }
}

export function useGoogleIdTokenRequest() {
  const isExpoGoNative = Platform.OS !== "web" && Constants.appOwnership === "expo";
  const isNativePlatform = Platform.OS === "ios" || Platform.OS === "android";
  const canUseNativeGoogle = isNativePlatform && !isExpoGoNative;
  const hasWebClient = Boolean(env.googleWebClientId);
  const hasNativeClient =
    Platform.OS === "android"
      ? Boolean(env.googleAndroidClientId)
      : Platform.OS === "ios"
        ? Boolean(env.googleIosClientId)
        : false;
  const [nativeIdToken, setNativeIdToken] = useState<string | undefined>(undefined);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: env.googleWebClientId || undefined,
    webClientId: env.googleWebClientId || undefined,
    iosClientId: env.googleIosClientId || undefined,
    androidClientId: env.googleAndroidClientId || undefined,
    selectAccount: true
  });

  useEffect(() => {
    if (!canUseNativeGoogle) {
      return;
    }

    const nativeGoogle = getNativeGoogleModule();
    nativeGoogle?.GoogleSignin.configure({
      webClientId: env.googleWebClientId || undefined,
      iosClientId: env.googleIosClientId || undefined
    });
  }, [canUseNativeGoogle]);

  const startGoogleSignIn = useCallback(async () => {
    if (Platform.OS === "web") {
      setNativeIdToken(undefined);
      await promptAsync();
      return;
    }

    if (!canUseNativeGoogle) {
      throw new Error("Google sign-in requires a development build on mobile.");
    }

    const nativeGoogle = getNativeGoogleModule();
    if (!nativeGoogle) {
      throw new Error("Google sign-in native module is unavailable. Rebuild the app.");
    }

    await nativeGoogle.GoogleSignin.hasPlayServices({
      showPlayServicesUpdateDialog: true
    });

    const result = await nativeGoogle.GoogleSignin.signIn();
    if (result.type !== "success") {
      return;
    }

    const nextIdToken = result.data.idToken;
    if (!nextIdToken) {
      throw new Error("Google sign-in did not return an ID token.");
    }

    setNativeIdToken(nextIdToken);
  }, [canUseNativeGoogle, promptAsync]);

  const idToken =
    Platform.OS === "web"
      ? response?.type === "success"
        ? response.params.id_token
        : undefined
      : nativeIdToken;

  return {
    request,
    response,
    startGoogleSignIn,
    idToken,
    isConfigured: Platform.OS === "web" ? hasWebClient : canUseNativeGoogle && hasWebClient && hasNativeClient,
    isExpoGoNative
  };
}

export async function signOutFromGoogleProvider() {
  if (Platform.OS === "web") {
    return;
  }

  const nativeGoogle = getNativeGoogleModule();
  if (!nativeGoogle) {
    return;
  }

  try {
    await nativeGoogle.GoogleSignin.signOut();
  } catch {
    // Ignore Google provider sign-out failures during local logout cleanup.
  }
}
