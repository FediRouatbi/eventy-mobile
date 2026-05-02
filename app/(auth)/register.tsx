import { Link, useRouter } from "expo-router";
import { useState } from "react";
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

export default function RegisterScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { register } = useAuthSession();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      showToast({
        title: "Missing details",
        message: "Name, email, and password are required.",
        tone: "error"
      });
      return;
    }

    setIsSubmitting(true);
    const toastId = showLoadingToast("Creating your account...", "Registration");

    try {
      const message = await register(name, email, password);
      updateToast(toastId, {
        title: "Check your email",
        message: message || "Verify your email before signing in.",
        tone: "success"
      });
      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 700);
    } catch (submitError) {
      const message = getErrorMessage(submitError, "Unable to register right now.");
      updateToast(toastId, {
        title: "Registration failed",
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
            <Text style={[styles.kicker, { color: colors.mutedForeground }]}>Eventy</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Create account</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>
              Create your account to book tickets, manage orders, and access your event wallet.
            </Text>

            <View style={[styles.inputWrap, styles.inputWithIcon, { borderColor: colors.input, borderRadius: radius.md }]}>
              <TextInput
                autoCapitalize="words"
                autoComplete="name"
                enterKeyHint="next"
                onChangeText={setName}
                placeholder="Full name"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                underlineColorAndroid="transparent"
                value={name}
              />
            </View>

            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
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
                autoComplete="new-password"
                enterKeyHint="done"
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
                style={[styles.input, styles.inputWithTrailingIcon, { color: colors.foreground }]}
                textContentType="newPassword"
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
                {isSubmitting ? "Creating..." : "Create account"}
              </Text>
            </Pressable>

            <Link href="/(auth)/login" asChild>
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
                  Back to login
                </Text>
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
