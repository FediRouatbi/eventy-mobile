import { Link, Redirect, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { Surface } from "@/components/ui/Surface";
import { clearReservationSnapshot } from "@/features/checkout/reservation-store";
import { useAuthSession } from "@/features/auth/session";
import { useMyCheckoutOrderByIdQuery } from "@/features/orders/api";
import { formatOrderTotal } from "@/features/orders/display";
import { useAppTheme } from "@/lib/theme/provider";

export default function CheckoutSuccessScreen() {
  const { colors, radius } = useAppTheme();
  const queryClient = useQueryClient();
  const { session, isHydrating, getFreshAccessToken } = useAuthSession();
  const params = useLocalSearchParams<{ order_id?: string }>();
  const orderId = typeof params.order_id === "string" ? params.order_id : "";
  const accessToken = session.isAuthenticated ? session.accessToken : null;
  const { data: order, isLoading, isError, error, refetch } = useMyCheckoutOrderByIdQuery(
    orderId,
    accessToken,
    getFreshAccessToken
  );

  useEffect(() => {
    void clearReservationSnapshot();
    void queryClient.invalidateQueries({ queryKey: ["me", "orders"] });
    void queryClient.invalidateQueries({ queryKey: ["me", "tickets"] });
  }, [queryClient]);

  if (!isHydrating && !session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Surface style={styles.heroCard}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Payment complete</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Your order is being confirmed</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            We are refreshing your receipt and tickets. If payment is still processing, check orders again in a moment.
          </Text>
        </Surface>

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading order status...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.card}>
            <Text style={[styles.errorTitle, { color: colors.destructive }]}>Could not load this order yet.</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {error instanceof Error ? error.message : "Please try again."}
            </Text>
            <Pressable
              onPress={() => {
                void refetch();
              }}
              style={[styles.primaryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}
            >
              <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>Refresh status</Text>
            </Pressable>
          </Surface>
        ) : null}

        {order ? (
          <Surface style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{order.order_number}</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Status: {order.status}</Text>
            <Text style={[styles.totalText, { color: colors.primary }]}>
              {formatOrderTotal(order.subtotal, order.currency)}
            </Text>
          </Surface>
        ) : null}

        <View style={styles.actions}>
          <Link href="/(app)/(tabs)/tickets" asChild>
            <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
              <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>View tickets</Text>
            </Pressable>
          </Link>
          <Link href="/(app)/(tabs)/orders" asChild>
            <Pressable style={[styles.outlineButton, { borderColor: colors.border, borderRadius: radius.md }]}>
              <Text style={[styles.outlineButtonText, { color: colors.foreground }]}>Open orders</Text>
            </Pressable>
          </Link>
        </View>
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
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 18
  },
  card: {
    gap: 8
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700"
  },
  metaText: {
    fontSize: 13,
    lineHeight: 19
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700"
  },
  totalText: {
    fontSize: 16,
    fontWeight: "700"
  },
  actions: {
    gap: 10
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
