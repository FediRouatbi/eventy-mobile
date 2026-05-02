import { Link } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { Surface } from "@/components/ui/Surface";
import { clearReservationSnapshot } from "@/features/checkout/reservation-store";
import { useAppTheme } from "@/lib/theme/provider";

export default function CheckoutCancelScreen() {
  const { colors, radius } = useAppTheme();

  useEffect(() => {
    void clearReservationSnapshot();
  }, []);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Surface style={styles.card}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Checkout cancelled</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>No payment was taken</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Your reservation was cleared. You can choose tickets again whenever you are ready.
          </Text>
          <Link href="/(app)/(tabs)/events" asChild>
            <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
              <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>Back to events</Text>
            </Pressable>
          </Link>
          <Link href="/(app)/(tabs)/orders" asChild>
            <Pressable style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}>
              <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>View orders</Text>
            </Pressable>
          </Link>
        </Surface>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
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
    fontWeight: "700",
    lineHeight: 34
  },
  body: {
    fontSize: 14,
    lineHeight: 21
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
