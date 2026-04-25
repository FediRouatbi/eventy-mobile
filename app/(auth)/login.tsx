import { Link } from "expo-router";
import { useState } from "react";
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
import { useAuthSession } from "@/features/auth/session";
import { ApiError } from "@/lib/api/client";
import { useAppTheme } from "@/lib/theme/provider";

export default function LoginScreen() {
  const { colors, radius } = useAppTheme();
  const { signIn } = useAuthSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await signIn(email, password);
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.message);
      } else if (submitError instanceof Error) {
        setError(submitError.message);
      } else {
        setError("Unable to sign in right now.");
      }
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
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg
              }
            ]}
          >
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>Eventy</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Welcome back</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>
              Sign in with your Eventy credentials.
            </Text>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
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
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={password}
              />
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            ) : null}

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

            <Link href="/(auth)/register" asChild>
              <Pressable
                style={[
                  styles.secondaryButton,
                  {
                    borderColor: colors.border,
                    borderRadius: radius.md
                  }
                ]}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.foreground }]}>
                  Create account
                </Text>
              </Pressable>
            </Link>
          </View>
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
    borderWidth: 1,
    padding: 20,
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
  errorText: {
    fontSize: 13,
    fontWeight: "600"
  },
  primaryButton: {
    marginTop: 2,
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
  secondaryButtonText: {
    fontWeight: "600",
    textAlign: "center"
  }
});
