import { Pressable, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { useAuthSession } from "@/features/auth/session";
import { useAppTheme } from "@/lib/theme/provider";

export default function OnboardingScreen() {
  const { colors, radius } = useAppTheme();
  const { completeOnboarding, session } = useAuthSession();

  return (
    <Screen contentStyle={styles.screenContent}>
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
        <Text style={[styles.kicker, { color: colors.mutedForeground }]}>Onboarding</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Hi {session.userName ?? "there"}</Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>
          This is the onboarding phase shell. We will add profile setup, interests, and notification permissions here.
        </Text>
        <Pressable
          onPress={() => {
            void completeOnboarding();
          }}
          style={[
            styles.primaryButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md
            }
          ]}
        >
          <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>
            Finish onboarding
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    justifyContent: "center"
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
  primaryButton: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  primaryButtonText: {
    fontWeight: "700",
    textAlign: "center"
  }
});
