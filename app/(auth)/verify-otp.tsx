import { Link, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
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

export default function VerifyOtpScreen() {
  const { colors, radius } = useAppTheme();
  const { verifyRegistrationOtp, resendRegistrationOtp } = useAuthSession();
  const params = useLocalSearchParams<{ email?: string }>();

  const initialEmail = useMemo(() => {
    if (typeof params.email === "string") {
      return params.email;
    }

    return "";
  }, [params.email]);

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleVerify() {
    if (!email.trim() || !otp.trim()) {
      setError("Email and OTP are required.");
      return;
    }

    setError(null);
    setFeedback(null);
    setIsSubmitting(true);

    try {
      await verifyRegistrationOtp(email, otp);
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.message);
      } else if (submitError instanceof Error) {
        setError(submitError.message);
      } else {
        setError("Unable to verify OTP right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      setError("Enter your email to resend OTP.");
      return;
    }

    setError(null);
    setFeedback(null);
    setIsResending(true);

    try {
      const message = await resendRegistrationOtp(email);
      setFeedback(message || "OTP resent successfully.");
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.message);
      } else if (submitError instanceof Error) {
        setError(submitError.message);
      } else {
        setError("Unable to resend OTP right now.");
      }
    } finally {
      setIsResending(false);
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
            <Text style={[styles.title, { color: colors.foreground }]}>Verify OTP</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>
              Enter the 6-digit code sent to your email to complete registration.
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
                keyboardType="number-pad"
                maxLength={6}
                onChangeText={(value) => setOtp(value.replace(/\D+/g, ""))}
                placeholder="6-digit OTP"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={otp}
              />
            </View>

            {error ? (
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            ) : null}
            {feedback ? (
              <Text style={[styles.feedbackText, { color: colors.primary }]}>{feedback}</Text>
            ) : null}

            <Pressable
              disabled={isSubmitting}
              onPress={handleVerify}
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
                {isSubmitting ? "Verifying..." : "Verify and continue"}
              </Text>
            </Pressable>

            <Pressable
              disabled={isResending}
              onPress={handleResend}
              style={[
                styles.secondaryButton,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  opacity: isResending ? 0.7 : 1
                }
              ]}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.foreground }]}>
                {isResending ? "Resending..." : "Resend OTP"}
              </Text>
            </Pressable>

            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={[styles.linkText, { color: colors.mutedForeground }]}>Back to login</Text>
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
  feedbackText: {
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
  },
  linkText: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600"
  }
});
