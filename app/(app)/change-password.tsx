import { useState } from "react";
import { Redirect } from "expo-router";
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
import { Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { useAuthSession } from "@/features/auth/session";
import { getErrorMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/lib/theme/provider";

export default function ChangePasswordScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { updatePassword, session, isHydrating, canChangePassword } = useAuthSession();
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNextPassword, setShowNextPassword] = useState(false);

  if (!isHydrating && !session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  async function handleSubmit() {
    if (!canChangePassword) {
      showToast({
        title: "Google account",
        message: "This account signs in with Google, so there is no password to change here.",
        tone: "info"
      });
      return;
    }

    if (!currentPassword.trim() || !nextPassword.trim()) {
      showToast({
        title: "Missing details",
        message: "Both password fields are required.",
        tone: "error"
      });
      return;
    }

    setIsSubmitting(true);
    const toastId = showLoadingToast("Updating your password...", "Security");

    try {
      await updatePassword(currentPassword, nextPassword);
      setCurrentPassword("");
      setNextPassword("");
      updateToast(toastId, {
        title: "Password updated",
        message: "Use your new password next time you sign in.",
        tone: "success"
      });
    } catch (submitError) {
      const message = getErrorMessage(submitError, "Unable to update password right now.");
      updateToast(toastId, {
        title: "Password update failed",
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
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>Account</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Change Password</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Firebase will verify your current password before saving the new one.
            </Text>

            <View style={[styles.inputWrap, styles.inputWithIcon, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoComplete="current-password"
                enterKeyHint="next"
                onChangeText={setCurrentPassword}
                placeholder="Current password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showCurrentPassword}
                style={[styles.input, styles.inputWithTrailingIcon, { color: colors.foreground }]}
                textContentType="password"
                underlineColorAndroid="transparent"
                value={currentPassword}
              />
              <Pressable
                hitSlop={8}
                onPress={() => setShowCurrentPassword((current) => !current)}
                style={styles.passwordToggle}
              >
                <Ionicons
                  name={showCurrentPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>

            <View style={[styles.inputWrap, styles.inputWithIcon, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoComplete="new-password"
                enterKeyHint="done"
                onChangeText={setNextPassword}
                placeholder="New password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showNextPassword}
                style={[styles.input, styles.inputWithTrailingIcon, { color: colors.foreground }]}
                textContentType="newPassword"
                underlineColorAndroid="transparent"
                value={nextPassword}
              />
              <Pressable
                hitSlop={8}
                onPress={() => setShowNextPassword((current) => !current)}
                style={styles.passwordToggle}
              >
                <Ionicons
                  name={showNextPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>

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
                {isSubmitting ? "Updating..." : canChangePassword ? "Update password" : "Google account"}
              </Text>
            </Pressable>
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
  button: {
    marginTop: 4,
    paddingVertical: 12
  },
  buttonText: {
    textAlign: "center",
    fontWeight: "700"
  }
});
