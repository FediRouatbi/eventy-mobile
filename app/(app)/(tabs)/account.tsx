import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { SectionHeader, Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { fetchMe } from "@/features/auth/api";
import { useAuthSession } from "@/features/auth/session";
import { getErrorMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/lib/theme/provider";

export default function AccountTabScreen() {
  const { colors, radius, mode, setMode } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { session, isHydrating, signOut, updateProfile, getFreshAccessToken } = useAuthSession();
  const [name, setName] = useState(session.userName ?? "");
  const [email, setEmail] = useState(session.userEmail ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegisteringNotifications, setIsRegisteringNotifications] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["auth", "me", session.accessToken],
    queryFn: async () => fetchMe(await getFreshAccessToken()),
    enabled: Boolean(session.accessToken),
    staleTime: 10_000
  });

  useEffect(() => {
    if (profileQuery.data) {
      setName(profileQuery.data.name);
      setEmail(profileQuery.data.email);
      return;
    }

    if (session.userName || session.userEmail) {
      setName(session.userName ?? "");
      setEmail(session.userEmail ?? "");
    }
  }, [profileQuery.data, session.userEmail, session.userName]);

  const normalizedName = name.trim();
  const savedName = (profileQuery.data?.name ?? session.userName ?? "").trim();
  const savedEmail = (profileQuery.data?.email ?? session.userEmail ?? "").trim().toLowerCase();
  const hasProfileChanges = normalizedName !== savedName;

  const nextThemeMode = mode === "system" ? "light" : mode === "light" ? "dark" : "system";

  if (!isHydrating && !session.isAuthenticated) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <Surface style={styles.heroCard}>
            <Text style={[styles.kicker, { color: colors.primary }]}>Account</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Sign in to manage Eventy</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>
              Browse events as a guest, or sign in to view your tickets, orders, receipts, and account settings.
            </Text>
          </Surface>

          <Surface style={styles.card}>
            <SectionHeader title="Continue with an account" subtitle="Tickets and receipts are saved to your profile." />
            <Link href="/(auth)/login" asChild>
              <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
                <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>Login</Text>
              </Pressable>
            </Link>
            <Link href="/(auth)/register" asChild>
              <Pressable style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}>
                <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>Create account</Text>
              </Pressable>
            </Link>
          </Surface>

          <Surface style={styles.card}>
            <SectionHeader title="Appearance" subtitle={`Current theme: ${mode}.`} />
            <Pressable
              onPress={() => setMode(nextThemeMode)}
              style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}
            >
              <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>Switch to {nextThemeMode}</Text>
            </Pressable>
          </Surface>
        </ScrollView>
      </Screen>
    );
  }

  async function handleSave() {
    if (!normalizedName) {
      showToast({
        title: "Name required",
        message: "Enter your full name before saving.",
        tone: "error"
      });
      return;
    }

    if (!hasProfileChanges) {
      showToast({
        title: "No changes",
        message: "There are no profile changes to save.",
        tone: "info"
      });
      return;
    }

    setIsSubmitting(true);
    const toastId = showLoadingToast("Saving your profile...", "Profile");

    try {
      await updateProfile(normalizedName, savedEmail);
      updateToast(toastId, {
        title: "Profile saved",
        message: "Your account details were updated.",
        tone: "success"
      });
      void profileQuery.refetch();
    } catch (submitError) {
      const message = getErrorMessage(submitError, "Unable to update profile right now.");
      updateToast(toastId, {
        title: "Profile save failed",
        message,
        tone: "error"
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEnableNotifications() {
    setIsRegisteringNotifications(true);
    const toastId = showLoadingToast("Registering this device...", "Notifications");

    try {
      const accessToken = await getFreshAccessToken();
      const { registerCurrentDeviceForNotifications } = await import("@/features/notifications/device");
      const message = await registerCurrentDeviceForNotifications(accessToken);
      updateToast(toastId, {
        title: "Notifications enabled",
        message,
        tone: "success"
      });
    } catch (notificationError) {
      updateToast(toastId, {
        title: "Notifications unavailable",
        message: getErrorMessage(notificationError, "Could not enable notifications on this device."),
        tone: "error"
      });
    } finally {
      setIsRegisteringNotifications(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Surface style={styles.heroCard}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Account</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Profile settings</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Update your details, manage sign-in settings, and keep your account information current.
          </Text>
        </Surface>

        <Surface style={styles.card}>
          <SectionHeader title="Profile details" subtitle="Used for orders, tickets, and checkout receipts." />
          {profileQuery.isLoading ? (
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading profile...</Text>
          ) : null}
          {profileQuery.isError ? (
            <Text style={[styles.metaText, { color: colors.destructive }]}>
              {profileQuery.error instanceof Error ? profileQuery.error.message : "Could not load profile."}
            </Text>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Full name</Text>
            <View style={[styles.inputWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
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
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Email address</Text>
            <View
              style={[
                styles.readOnlyField,
                {
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                  borderRadius: radius.md
                }
              ]}
            >
              <Text style={[styles.readOnlyText, { color: colors.foreground }]}>{email || "No email on file"}</Text>
            </View>
            <Text style={[styles.fieldHelp, { color: colors.mutedForeground }]}>
              Email is used for login and receipts. Contact support if you need to change it.
            </Text>
          </View>

          <Pressable
            disabled={isSubmitting}
            onPress={handleSave}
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
              {isSubmitting ? "Saving..." : "Save profile"}
            </Text>
          </Pressable>
        </Surface>

        <Surface style={styles.card}>
          <SectionHeader title="Security" subtitle={`Signed in as ${session.userEmail ?? "unknown user"}.`} />

          <Link href="/(app)/change-password" asChild>
            <Pressable
              style={[
                styles.securityButton,
                {
                  backgroundColor: colors.foreground,
                  borderRadius: radius.md
                }
              ]}
            >
              <View style={styles.securityButtonContent}>
                <Ionicons name="key-outline" size={20} color={colors.background} />
                <Text style={[styles.securityButtonText, { color: colors.background }]}>Change password</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.background} />
            </Pressable>
          </Link>

          <Pressable
            onPress={() => {
              void signOut();
            }}
            style={[styles.destructiveButton, { backgroundColor: colors.destructive, borderRadius: radius.md }]}
          >
            <Text style={[styles.primaryButtonText, { color: colors.destructiveForeground }]}>Sign out</Text>
          </Pressable>
        </Surface>

        <Surface style={styles.card}>
          <SectionHeader title="Notifications" subtitle="Register this device for event updates and ticket reminders." />
          <Pressable
            disabled={isRegisteringNotifications}
            onPress={() => {
              void handleEnableNotifications();
            }}
            style={[
              styles.securityButton,
              {
                backgroundColor: colors.accent,
                borderRadius: radius.md,
                opacity: isRegisteringNotifications ? 0.7 : 1
              }
            ]}
          >
            <View style={styles.securityButtonContent}>
              <Ionicons name="notifications-outline" size={20} color={colors.accentForeground} />
              <Text style={[styles.securityButtonText, { color: colors.accentForeground }]}>
                {isRegisteringNotifications ? "Enabling..." : "Enable notifications"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.accentForeground} />
          </Pressable>
        </Surface>

        <Surface style={styles.card}>
          <SectionHeader title="Appearance" subtitle={`Current theme: ${mode}.`} />
          <Pressable
            onPress={() => setMode(nextThemeMode)}
            style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}
          >
            <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>Switch to {nextThemeMode}</Text>
          </Pressable>
        </Surface>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 36,
    gap: 14
  },
  heroCard: {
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
    fontWeight: "700",
    lineHeight: 34
  },
  body: {
    fontSize: 14,
    lineHeight: 21
  },
  card: {
    gap: 10
  },
  metaText: {
    fontSize: 13,
    lineHeight: 19
  },
  fieldGroup: {
    gap: 6
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700"
  },
  fieldHelp: {
    fontSize: 12,
    lineHeight: 17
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
  readOnlyField: {
    minHeight: 48,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  readOnlyText: {
    fontSize: 15,
    fontWeight: "600"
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
  },
  securityButton: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  securityButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  securityButtonText: {
    fontSize: 16,
    fontWeight: "800"
  },
  destructiveButton: {
    paddingHorizontal: 14,
    paddingVertical: 12
  }
});
