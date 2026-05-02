import { Link, Redirect } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { SectionHeader, Surface } from "@/components/ui/Surface";
import { useAuthSession } from "@/features/auth/session";
import { formatEventDate } from "@/features/events/display";
import { useMyCheckoutOrdersQuery } from "@/features/orders/api";
import { formatOrderTotal, summarizeOrderItems } from "@/features/orders/display";
import { useAppTheme } from "@/lib/theme/provider";

export default function OrdersTabScreen() {
  const { colors, radius } = useAppTheme();
  const { session, isHydrating, getFreshAccessToken } = useAuthSession();

  const accessToken = session.isAuthenticated ? session.accessToken : null;
  const { data, isLoading, isError, error, refetch } = useMyCheckoutOrdersQuery(accessToken, 20, getFreshAccessToken);
  const orders = data ?? [];

  if (!isHydrating && !session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            tintColor={colors.primary}
            colors={[colors.primary]}
            onRefresh={() => {
              void refetch();
            }}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Surface style={styles.heroCard}>
          <Text style={[styles.kicker, { color: colors.primary }]}>Orders</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Your receipts and payment status</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Review recent checkouts, payment status, and full receipt details in one place.
          </Text>

          <Pressable
            disabled={isLoading}
            onPress={() => {
              void refetch();
            }}
            style={[
              styles.refreshButton,
              {
                borderColor: colors.border,
                borderRadius: radius.md,
                opacity: isLoading ? 0.65 : 1
              }
            ]}
          >
            <Text style={[styles.refreshButtonText, { color: colors.foreground }]}>
              {isLoading ? "Refreshing..." : "Refresh orders"}
            </Text>
          </Pressable>
        </Surface>

        <SectionHeader
          title="Recent checkouts"
          subtitle="See your latest orders and open any receipt for full details."
          rightLabel={`${orders.length} order${orders.length === 1 ? "" : "s"}`}
        />

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading orders...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.feedbackCard}>
            <Text style={[styles.errorTitle, { color: colors.destructive }]}>Could not load orders.</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {error instanceof Error ? error.message : "Please try again."}
            </Text>
            <Pressable
              onPress={() => {
                void refetch();
              }}
              style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}
            >
              <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Try again</Text>
            </Pressable>
          </Surface>
        ) : null}

        {!isLoading && !isError && orders.length === 0 ? (
          <Surface style={styles.feedbackCard} tone="muted">
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No orders yet</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              Finish checkout and your receipts will show up here automatically.
            </Text>
            <Link href="/(app)/(tabs)/events" asChild>
              <Pressable style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
                <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Browse events</Text>
              </Pressable>
            </Link>
          </Surface>
        ) : null}

        {!isLoading && !isError
          ? orders.map((order) => (
              <Surface key={order.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View style={styles.orderHeaderText}>
                    <Text style={[styles.orderNumber, { color: colors.foreground }]}>{order.order_number}</Text>
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                      {order.customer_name} - {order.customer_email}
                    </Text>
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                      Updated {formatEventDate(order.updated_at)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
                    <Text style={[styles.statusText, { color: colors.accentForeground }]}>{order.status}</Text>
                  </View>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                    {order.items.length} line{order.items.length === 1 ? "" : "s"}
                  </Text>
                  <Text style={[styles.totalText, { color: colors.primary }]}>
                    {formatOrderTotal(order.subtotal, order.currency)}
                  </Text>
                </View>

                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{summarizeOrderItems(order)}</Text>

                <Link href={{ pathname: "/(app)/orders/[orderId]", params: { orderId: order.id } }} asChild>
                  <Pressable style={[styles.expandButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
                    <Text style={[styles.expandButtonText, { color: colors.primaryForeground }]}>View receipt details</Text>
                  </Pressable>
                </Link>
              </Surface>
            ))
          : null}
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
    fontWeight: "700"
  },
  body: {
    fontSize: 14,
    lineHeight: 21
  },
  refreshButton: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  refreshButtonText: {
    textAlign: "center",
    fontWeight: "600"
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 18
  },
  feedbackCard: {
    gap: 6
  },
  metaText: {
    fontSize: 13,
    lineHeight: 19
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700"
  },
  retryButton: {
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  retryText: {
    textAlign: "center",
    fontWeight: "700"
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700"
  },
  orderCard: {
    gap: 8
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8
  },
  orderHeaderText: {
    flex: 1,
    gap: 2
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: "700"
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700"
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8
  },
  totalText: {
    fontSize: 14,
    fontWeight: "700"
  },
  expandButton: {
    paddingHorizontal: 12,
    paddingVertical: 11
  },
  expandButtonText: {
    textAlign: "center",
    fontWeight: "700"
  }
});
