import { useState } from "react";
import { Redirect } from "expo-router";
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

export default function ChangePasswordScreen() {
  const { colors, radius } = useAppTheme();
  const { updatePassword, session, isHydrating } = useAuthSession();

  if (!isHydrating && !session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!currentPassword.trim() || !nextPassword.trim()) {
      setError("Both fields are required.");
      return;
    }

    setError(null);
    setFeedback(null);
    setIsSubmitting(true);

    try {
      await updatePassword(currentPassword, nextPassword);
      setCurrentPassword("");
      setNextPassword("");
      setFeedback("Password updated successfully.");
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.message);
      } else if (submitError instanceof Error) {
        setError(submitError.message);
      } else {
        setError("Unable to update password right now.");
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
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>Account</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Change Password</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Use a strong password you do not use anywhere else.
            </Text>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                onChangeText={setCurrentPassword}
                placeholder="Current password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={currentPassword}
              />
            </View>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                onChangeText={setNextPassword}
                placeholder="New password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={nextPassword}
              />
            </View>

            {error ? <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text> : null}
            {feedback ? <Text style={[styles.feedbackText, { color: colors.primary }]}>{feedback}</Text> : null}

            <Pressable
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={[
                styles.button,
                {
                  backgroundColor: colors.primary,
                  borderRadius: radius.md,
                  opacity: isSubmitting ? 0.7 : 1
                }
              ]}
            >
              <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
                {isSubmitting ? "Updating..." : "Update password"}
              </Text>
            </Pressable>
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
    gap: 12
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  title: {
    fontSize: 28,
    fontWeight: "700"
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21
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
  button: {
    marginTop: 4,
    paddingVertical: 12
  },
  buttonText: {
    textAlign: "center",
    fontWeight: "700"
  }
});
