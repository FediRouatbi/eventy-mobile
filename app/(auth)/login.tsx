import { Link, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Screen } from "@/components/layout/Screen";
import { StatBadge, Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { useGoogleIdTokenRequest } from "@/features/auth/google";
import { useAuthSession } from "@/features/auth/session";
import { getErrorMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/lib/theme/provider";

export default function LoginScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { signIn, signInWithGoogleIdToken } = useAuthSession();
  const router = useRouter();
  const {
    startGoogleSignIn,
    idToken,
    isConfigured,
    isExpoGoNative
  } = useGoogleIdTokenRequest();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const lastHandledGoogleToken = useRef<string | null>(null);

  useEffect(() => {
    if (!idToken || isGoogleSubmitting || lastHandledGoogleToken.current === idToken) {
      return;
    }

    async function finishGoogleLogin() {
      lastHandledGoogleToken.current = idToken as string;
      setIsGoogleSubmitting(true);
      const toastId = showLoadingToast("Signing you in with Google...", "Google");

      try {
        await signInWithGoogleIdToken(idToken as string, Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "web");
        updateToast(toastId, {
          title: "Logged in",
          message: "Welcome back to Eventy.",
          tone: "success"
        });
        router.replace("/(app)");
      } catch (submitError) {
        updateToast(toastId, {
          title: "Google login failed",
          message: getErrorMessage(submitError, "Unable to sign in with Google right now."),
          tone: "error"
        });
      } finally {
        setIsGoogleSubmitting(false);
      }
    }

    void finishGoogleLogin();
  }, [idToken, isGoogleSubmitting, router, showLoadingToast, signInWithGoogleIdToken, updateToast]);

  async function handleSubmit() {
    if (!email.trim() || !password.trim()) {
      showToast({
        title: "Missing details",
        message: "Email and password are required.",
        tone: "error"
      });
      return;
    }

    setIsSubmitting(true);
    const toastId = showLoadingToast("Signing you in...", "Login");

    try {
      await signIn(email, password);
      updateToast(toastId, {
        title: "Logged in",
        message: "Welcome back to Eventy.",
        tone: "success"
      });
      router.replace("/(app)");
    } catch (submitError) {
      const message = getErrorMessage(submitError, "Unable to sign in right now.");
      updateToast(toastId, {
        title: "Login failed",
        message,
        tone: "error"
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "android" ? 20 : 0}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.screenContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Surface style={styles.card}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Eventy</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Welcome back</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Sign in to manage your tickets, orders, and account details.
          </Text>

            <View style={styles.statsRow}>
              <StatBadge label="Discover" value="Events" />
              <StatBadge label="Manage" value="Tickets" />
              <StatBadge label="Track" value="Orders" />
            </View>

            <View style={[styles.inputWrap, styles.inputWithIcon, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                enterKeyHint="next"
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={email}
              />
            </View>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                enterKeyHint="done"
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
                style={[styles.input, styles.inputWithTrailingIcon, { color: colors.foreground }]}
                textContentType="password"
                underlineColorAndroid="transparent"
                value={password}
              />
              <Pressable
                hitSlop={8}
                onPress={() => setShowPassword((current) => !current)}
                style={styles.passwordToggle}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>

            <Pressable
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={[
                styles.primaryButton,
                {
                  backgroundColor: colors.primary,
                  borderRadius: radius.md,
                  opacity: isSubmitting ? 0.7 : 1
                }
              ]}
            >
              <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>
                {isSubmitting ? "Signing in..." : "Sign in"}
              </Text>
            </Pressable>

            <Pressable
              disabled={!isConfigured || isGoogleSubmitting}
              onPress={() => {
                void startGoogleSignIn();
              }}
              style={[
                styles.googleButton,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  opacity: !isConfigured || isGoogleSubmitting ? 0.55 : 1
                }
              ]}
            >
              <Ionicons name="logo-google" size={18} color={colors.foreground} />
              <Text style={[styles.googleButtonText, { color: colors.foreground }]}>
                {isGoogleSubmitting ? "Signing in..." : "Continue with Google"}
              </Text>
            </Pressable>
            {isExpoGoNative ? (
              <Text style={[styles.helperText, { color: colors.mutedForeground }]}>
                Google sign-in needs a development build on mobile. Expo Go cannot load the native Google SDK.
              </Text>
            ) : null}

            <Link href="/(auth)/register" asChild>
              <Pressable style={[styles.secondaryButton, { borderColor: colors.border, borderRadius: radius.md }]}>
                <Text style={[styles.secondaryButtonText, { color: colors.foreground }]}>Create account</Text>
              </Pressable>
            </Link>

            <Link href="/(auth)/forgot-password" asChild>
              <Pressable>
                <Text style={[styles.linkText, { color: colors.primary }]}>Forgot password?</Text>
              </Pressable>
            </Link>

            <Link href="/(app)" asChild>
              <Pressable>
                <Text style={[styles.linkText, { color: colors.mutedForeground }]}>Continue as guest</Text>
              </Pressable>
            </Link>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  screenContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingTop: 24,
    paddingBottom: 40
  },
  card: {
    gap: 14
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.4
  },
  title: {
    fontSize: 30,
    fontWeight: "700"
  },
  body: {
    fontSize: 15,
    lineHeight: 22
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  inputWrap: {
    borderWidth: 1,
    backgroundColor: "transparent"
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: "transparent",
    borderWidth: 0
  },
  inputWithIcon: {
    position: "relative"
  },
  inputWithTrailingIcon: {
    paddingRight: 52
  },
  passwordToggle: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: "center",
    justifyContent: "center"
  },
  primaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  primaryButtonText: {
    fontWeight: "700",
    textAlign: "center"
  },
  secondaryButton: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  googleButton: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  googleButtonText: {
    fontWeight: "700",
    textAlign: "center"
  },
  secondaryButtonText: {
    fontWeight: "600",
    textAlign: "center"
  },
  linkText: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600"
  },
  helperText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center"
  }
});
