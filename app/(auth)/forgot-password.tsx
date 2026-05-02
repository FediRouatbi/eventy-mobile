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
import { Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { useAuthSession } from "@/features/auth/session";
import { getErrorMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/lib/theme/provider";

export default function ForgotPasswordScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { requestPasswordResetEmail } = useAuthSession();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!email.trim()) {
      showToast({
        title: "Email required",
        message: "Enter the email on your Eventy account.",
        tone: "error"
      });
      return;
    }

    setIsSubmitting(true);
    const toastId = showLoadingToast("Sending reset instructions...", "Password reset");

    try {
      const message = await requestPasswordResetEmail(email);
      updateToast(toastId, {
        title: "Check your email",
        message: message || "We sent password reset instructions if the account exists.",
        tone: "success"
      });
    } catch (submitError) {
      updateToast(toastId, {
        title: "Reset failed",
        message: getErrorMessage(submitError, "Unable to start password reset right now."),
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
            <Text style={[styles.kicker, { color: colors.primary }]}>Account recovery</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Forgot password?</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>
              Enter your email and Firebase will send a secure password reset link.
            </Text>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                enterKeyHint="send"
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={email}
              />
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
                {isSubmitting ? "Sending..." : "Send reset email"}
              </Text>
            </Pressable>

            <Link href="/(auth)/login" asChild>
              <Pressable style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}>
                <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>Back to login</Text>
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
    letterSpacing: 1.2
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
  primaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  primaryButtonText: {
    textAlign: "center",
    fontWeight: "700"
  },
  outlineButton: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  outlineButtonText: {
    textAlign: "center",
    fontWeight: "600"
  }
});
