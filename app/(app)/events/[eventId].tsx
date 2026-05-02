import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";

import { Screen } from "@/components/layout/Screen";
import { SectionHeader, Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { useAuthSession } from "@/features/auth/session";
import {
  createCheckoutOrder,
  createStripeCheckoutSession,
  upsertReservation
} from "@/features/checkout/api";
import { readReservationSnapshot, writeReservationSnapshot } from "@/features/checkout/reservation-store";
import { PublicEventSession, usePublicEventDetailQuery } from "@/features/events/api";
import { formatEventDate, formatPrice } from "@/features/events/display";
import { getErrorMessage } from "@/lib/api/errors";
import { env } from "@/lib/env/config";
import { useAppTheme } from "@/lib/theme/provider";

function getEventImage(event: { banner_url?: string; poster_url?: string }) {
  return event.banner_url || event.poster_url || "";
}

function getSessionState(session: PublicEventSession) {
  if (session.status === "cancelled") {
    return { label: "Cancelled", canBuy: false };
  }

  if (session.status === "completed") {
    return { label: "Completed", canBuy: false };
  }

  const now = Date.now();
  const salesStart = session.sales_starts_at ? new Date(session.sales_starts_at).getTime() : null;
  const salesEnd = session.sales_ends_at ? new Date(session.sales_ends_at).getTime() : null;
  const totalLeft = (session.ticket_types ?? []).reduce((sum, item) => sum + item.quantity, 0);

  if (salesStart && salesStart > now) {
    return { label: "Sales not open", canBuy: false };
  }

  if (salesEnd && salesEnd < now) {
    return { label: "Sales ended", canBuy: false };
  }

  if (totalLeft <= 0) {
    return { label: "Sold out", canBuy: false };
  }

  return { label: "Available", canBuy: true };
}

export default function EventDetailsScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, showToast, updateToast } = useToast();
  const { session } = useAuthSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string }>();
  const eventId = typeof params.eventId === "string" ? params.eventId : "";
  const [selectedBySession, setSelectedBySession] = useState<Record<string, Record<string, number>>>({});
  const [buyingSessionId, setBuyingSessionId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = usePublicEventDetailQuery(eventId);
  const nextSession = data?.sessions?.[0];

  const sessionSelections = useMemo(() => selectedBySession, [selectedBySession]);
  const checkoutSummary = useMemo(() => {
    if (!data) {
      return null;
    }

    for (const sessionItem of data.sessions ?? []) {
      const ticketTypes = sessionItem.ticket_types ?? [];
      const selectedCount = ticketTypes.reduce((sum, ticketType) => {
        return sum + (sessionSelections[sessionItem.id]?.[ticketType.id] ?? 0);
      }, 0);

      if (selectedCount > 0) {
        const selectedSubtotal = ticketTypes.reduce((sum, ticketType) => {
          return sum + (sessionSelections[sessionItem.id]?.[ticketType.id] ?? 0) * ticketType.price;
        }, 0);

        return {
          sessionId: sessionItem.id,
          selectedCount,
          selectedSubtotal,
          state: getSessionState(sessionItem)
        };
      }
    }

    return null;
  }, [data, sessionSelections]);

  function getQuantity(sessionId: string, ticketTypeId: string) {
    return sessionSelections[sessionId]?.[ticketTypeId] ?? 0;
  }

  function setQuantity(sessionId: string, ticketTypeId: string, value: number) {
    setSelectedBySession((current) => {
      const currentSession = current[sessionId] ?? {};
      const nextSessionSelection = {
        ...currentSession,
        [ticketTypeId]: Math.max(0, value)
      };

      return {
        ...current,
        [sessionId]: nextSessionSelection
      };
    });
  }

  async function handleBuySession(sessionId: string) {
    if (!data) {
      return;
    }

    if (!session.isAuthenticated || !session.userName || !session.userEmail) {
      showToast({
        title: "Login required",
        message: "Please sign in first to continue to payment.",
        tone: "info"
      });
      router.push("/(auth)/login");
      return;
    }

    const selectedEntries = Object.entries(sessionSelections[sessionId] ?? {}).filter(([, quantity]) => quantity > 0);
    if (selectedEntries.length === 0) {
      showToast({
        title: "Select tickets",
        message: "Pick at least one ticket type for this session.",
        tone: "info"
      });
      return;
    }

    setBuyingSessionId(sessionId);
    const toastId = showLoadingToast("Reserving tickets and opening payment...", "Checkout");
    try {
      const previous = await readReservationSnapshot();
      const reservation = await upsertReservation({
        reservation_id: previous?.reservation_id,
        reservation_token: previous?.reservation_token,
        items: selectedEntries.map(([ticketTypeId, quantity]) => ({
          ticket_type_id: ticketTypeId,
          quantity
        }))
      });

      await writeReservationSnapshot({
        reservation_id: reservation.id,
        reservation_token: reservation.token,
        expires_at: reservation.expires_at
      });

      const checkoutOrder = await createCheckoutOrder({
        reservation_id: reservation.id,
        reservation_token: reservation.token,
        customer_name: session.userName,
        customer_email: session.userEmail
      });

      const webSuccessURL = `${env.webBaseUrl}/checkout/complete?session_id={CHECKOUT_SESSION_ID}&open_app=mobile`;
      const webCancelURL = `${env.webBaseUrl}/checkout/success?orderId=${encodeURIComponent(checkoutOrder.id)}&token=${encodeURIComponent(checkoutOrder.token)}&open_app=mobile&cancelled=1`;
      const stripeSession = await createStripeCheckoutSession(checkoutOrder.id, checkoutOrder.token, {
        success_url: webSuccessURL,
        cancel_url: webCancelURL
      });
      updateToast(toastId, {
        title: "Opening checkout",
        message: "Complete payment securely to receive your tickets.",
        tone: "success"
      });
      await Linking.openURL(stripeSession.checkout_url);
    } catch (error) {
      updateToast(toastId, {
        title: "Checkout failed",
        message: getErrorMessage(error, "Could not start payment. Please try again."),
        tone: "error"
      });
    } finally {
      setBuyingSessionId(null);
    }
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.container, checkoutSummary ? styles.containerWithCheckoutBar : null]}
        showsVerticalScrollIndicator={false}
      >
        <Link href="/(app)/(tabs)/events" asChild>
          <Pressable>
            <Text style={[styles.backText, { color: colors.mutedForeground }]}>Back to events</Text>
          </Pressable>
        </Link>

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading event details...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.feedbackCard}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>Could not load this event.</Text>
            <Pressable
              onPress={() => {
                void refetch();
              }}
              style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}
            >
              <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Retry</Text>
            </Pressable>
          </Surface>
        ) : null}

        {!isLoading && !isError && data ? (
          <>
            <Surface style={styles.heroCard}>
              {getEventImage(data) ? (
                <Image source={{ uri: getEventImage(data) }} style={[styles.heroImage, { borderRadius: radius.md }]} />
              ) : (
                <View style={[styles.heroFallback, { backgroundColor: colors.accent, borderRadius: radius.md }]} />
              )}

              <View style={styles.heroCopy}>
                <Text style={[styles.kicker, { color: colors.primary }]}>{data.category_name}</Text>
                <Text style={[styles.title, { color: colors.foreground }]}>{data.title}</Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  {data.city}, {data.country} - {data.venue_name}
                </Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                  Hosted by {data.organizer_name}
                </Text>
                <Text style={[styles.price, { color: colors.primary }]}>
                  From {formatPrice(data.price_from, data.currency)}
                </Text>
                <Text style={[styles.summary, { color: colors.mutedForeground }]}>{data.description}</Text>
              </View>

              <View style={styles.infoRail}>
                <Surface style={styles.infoCard} tone="accent">
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Next session</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>
                    {formatEventDate(nextSession?.starts_at ?? data.next_session_starts_at)}
                  </Text>
                </Surface>
                <Surface style={styles.infoCard} tone="accent">
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Venue</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>{data.venue_name}</Text>
                  <Text style={[styles.infoSubtext, { color: colors.mutedForeground }]}>{data.venue_address}</Text>
                </Surface>
                <Surface style={styles.infoCard} tone="accent">
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Tickets left</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>{String(data.tickets_left)}</Text>
                </Surface>
              </View>
            </Surface>

            <SectionHeader
              title="Choose a session"
              subtitle="Pick a session, choose ticket quantities, and continue to checkout."
            />
            {(data.sessions ?? []).length === 0 ? (
              <Surface tone="muted">
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>No sessions yet.</Text>
              </Surface>
            ) : (
              (data.sessions ?? []).map((sessionItem) => {
                const ticketTypes = sessionItem.ticket_types ?? [];
                const sessionState = getSessionState(sessionItem);
                const selectedCount = ticketTypes.reduce((sum, ticketType) => {
                  return sum + getQuantity(sessionItem.id, ticketType.id);
                }, 0);
                const selectedSubtotal = ticketTypes.reduce((sum, ticketType) => {
                  return sum + getQuantity(sessionItem.id, ticketType.id) * ticketType.price;
                }, 0);
                const isBuyingThisSession = buyingSessionId === sessionItem.id;
                const buyDisabled =
                  !sessionState.canBuy ||
                  isBuyingThisSession ||
                  (session.isAuthenticated && selectedCount === 0);

                return (
                  <Surface key={sessionItem.id} style={styles.sessionCard}>
                    <View style={styles.sessionTopRow}>
                      <View style={styles.sessionHeaderText}>
                        <Text style={[styles.sessionDate, { color: colors.foreground }]}>
                          {formatEventDate(sessionItem.starts_at)}
                        </Text>
                        <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                          Ends {formatEventDate(sessionItem.ends_at)}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.sessionBadge,
                          {
                            backgroundColor: colors.accent,
                            borderRadius: radius.md
                          }
                        ]}
                      >
                        <Text style={[styles.sessionBadgeText, { color: colors.accentForeground }]}>
                          {sessionState.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                      {ticketTypes.length} ticket type{ticketTypes.length === 1 ? "" : "s"} available for this session
                    </Text>

                    {ticketTypes.map((ticketType) => {
                      const maxSelectable = Math.max(0, Math.min(ticketType.max_per_order, ticketType.quantity));
                      const quantity = getQuantity(sessionItem.id, ticketType.id);
                      const isSoldOut = maxSelectable === 0;

                      return (
                        <Surface
                          key={ticketType.id}
                          style={[styles.ticketTypeCard, isSoldOut ? styles.ticketTypeCardDisabled : null]}
                          tone="accent"
                        >
                          <View style={styles.ticketTopRow}>
                            <View style={styles.ticketTextCol}>
                              <Text style={[styles.ticketTypeName, { color: colors.foreground }]}>{ticketType.name}</Text>
                              {ticketType.description ? (
                                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{ticketType.description}</Text>
                              ) : null}
                              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                                {formatPrice(ticketType.price, data.currency)} - Max {ticketType.max_per_order} - {ticketType.quantity} left
                              </Text>
                            </View>
                            <Text style={[styles.ticketPrice, { color: colors.primary }]}>
                              {formatPrice(ticketType.price, data.currency)}
                            </Text>
                          </View>

                          <View style={styles.quantityRow}>
                            <Pressable
                              disabled={quantity === 0 || isSoldOut}
                              hitSlop={8}
                              onPress={() => setQuantity(sessionItem.id, ticketType.id, quantity - 1)}
                              style={[
                                styles.quantityButton,
                                {
                                  borderColor: colors.border,
                                  borderRadius: radius.sm,
                                  opacity: quantity === 0 || isSoldOut ? 0.45 : 1
                                }
                              ]}
                            >
                              <Text style={[styles.quantityButtonText, { color: colors.foreground }]}>-</Text>
                            </Pressable>
                            <Text style={[styles.quantityValue, { color: colors.foreground }]}>{quantity}</Text>
                            <Pressable
                              disabled={isSoldOut || quantity >= maxSelectable}
                              hitSlop={8}
                              onPress={() => setQuantity(sessionItem.id, ticketType.id, Math.min(quantity + 1, maxSelectable))}
                              style={[
                                styles.quantityButton,
                                {
                                  borderColor: colors.border,
                                  borderRadius: radius.sm,
                                  opacity: isSoldOut || quantity >= maxSelectable ? 0.45 : 1
                                }
                              ]}
                            >
                              <Text style={[styles.quantityButtonText, { color: colors.foreground }]}>+</Text>
                            </Pressable>
                          </View>
                        </Surface>
                      );
                    })}

                    <Surface style={styles.selectionSummary} tone="muted">
                      <View style={styles.selectionSummaryCopy}>
                        <Text style={[styles.selectionSummaryText, { color: colors.foreground }]}>
                          {selectedCount === 0
                            ? "No tickets selected yet"
                            : `${selectedCount} ticket${selectedCount === 1 ? "" : "s"} selected`}
                        </Text>
                        <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                          {sessionState.canBuy
                            ? "Review your subtotal before checkout."
                            : "This session is not currently available for checkout."}
                        </Text>
                      </View>
                      <Text style={[styles.selectionSummaryAmount, { color: colors.primary }]}>
                        {formatPrice(selectedSubtotal, data.currency)}
                      </Text>
                    </Surface>

                    <Pressable
                      disabled={buyDisabled}
                      onPress={() => {
                        void handleBuySession(sessionItem.id);
                      }}
                      style={[
                        styles.buyButton,
                        {
                          backgroundColor: colors.primary,
                          borderRadius: radius.md,
                          opacity: buyDisabled ? 0.6 : 1
                        }
                      ]}
                    >
                      <Text style={[styles.buyButtonText, { color: colors.primaryForeground }]}>
                        {!sessionState.canBuy
                          ? sessionState.label
                          : isBuyingThisSession
                            ? "Starting checkout..."
                            : !session.isAuthenticated
                              ? "Sign in to continue"
                              : selectedCount === 0
                                ? "Select tickets to continue"
                                : "Continue to secure checkout"}
                      </Text>
                    </Pressable>
                  </Surface>
                );
              })
            )}
          </>
        ) : null}
      </ScrollView>
      {data && checkoutSummary ? (
        <View
          style={[
            styles.checkoutBar,
            {
              backgroundColor: colors.card,
              borderColor: colors.border
            }
          ]}
        >
          <View style={styles.checkoutBarCopy}>
            <Text style={[styles.checkoutBarTitle, { color: colors.foreground }]}>
              {checkoutSummary.selectedCount} ticket{checkoutSummary.selectedCount === 1 ? "" : "s"}
            </Text>
            <Text style={[styles.checkoutBarMeta, { color: colors.mutedForeground }]}>
              {formatPrice(checkoutSummary.selectedSubtotal, data.currency)}
            </Text>
          </View>
          <Pressable
            disabled={buyingSessionId === checkoutSummary.sessionId || !checkoutSummary.state.canBuy}
            onPress={() => {
              void handleBuySession(checkoutSummary.sessionId);
            }}
            style={[
              styles.checkoutBarButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.md,
                opacity: buyingSessionId === checkoutSummary.sessionId || !checkoutSummary.state.canBuy ? 0.65 : 1
              }
            ]}
          >
            <Text style={[styles.checkoutBarButtonText, { color: colors.primaryForeground }]}>
              {buyingSessionId === checkoutSummary.sessionId
                ? "Starting..."
                : session.isAuthenticated
                  ? "Checkout"
                  : "Sign in"}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 36,
    gap: 14
  },
  containerWithCheckoutBar: {
    paddingBottom: 112
  },
  backText: {
    fontSize: 14,
    fontWeight: "600"
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24
  },
  feedbackCard: {
    gap: 8
  },
  heroCard: {
    gap: 14
  },
  heroImage: {
    width: "100%",
    height: 228,
    resizeMode: "cover"
  },
  heroFallback: {
    width: "100%",
    height: 228
  },
  heroCopy: {
    gap: 4
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.1
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    lineHeight: 37
  },
  metaText: {
    fontSize: 14,
    lineHeight: 20
  },
  summary: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 22
  },
  price: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "700"
  },
  infoRail: {
    gap: 10
  },
  infoCard: {
    gap: 4
  },
  infoLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "700"
  },
  infoSubtext: {
    fontSize: 13,
    lineHeight: 18
  },
  sessionCard: {
    gap: 12
  },
  sessionTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    flexWrap: "wrap"
  },
  sessionHeaderText: {
    flex: 1,
    gap: 2
  },
  sessionDate: {
    fontSize: 18,
    fontWeight: "700"
  },
  sessionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  sessionBadgeText: {
    fontSize: 12,
    fontWeight: "700"
  },
  ticketTypeCard: {
    gap: 8,
    padding: 12
  },
  ticketTypeCardDisabled: {
    opacity: 0.72
  },
  ticketTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8
  },
  ticketTextCol: {
    flex: 1,
    gap: 2
  },
  ticketTypeName: {
    fontSize: 15,
    fontWeight: "700"
  },
  ticketPrice: {
    fontSize: 14,
    fontWeight: "700"
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 20
  },
  quantityValue: {
    minWidth: 20,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700"
  },
  selectionSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12
  },
  selectionSummaryCopy: {
    flex: 1,
    minWidth: 180
  },
  selectionSummaryText: {
    fontSize: 14,
    fontWeight: "700"
  },
  selectionSummaryAmount: {
    marginLeft: "auto",
    fontSize: 16,
    fontWeight: "700"
  },
  buyButton: {
    paddingHorizontal: 14,
    paddingVertical: 13
  },
  buyButtonText: {
    textAlign: "center",
    fontWeight: "700"
  },
  errorText: {
    fontSize: 14,
    fontWeight: "600"
  },
  retryButton: {
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  retryText: {
    textAlign: "center",
    fontWeight: "700"
  },
  checkoutBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  checkoutBarCopy: {
    flex: 1
  },
  checkoutBarTitle: {
    fontSize: 15,
    fontWeight: "800"
  },
  checkoutBarMeta: {
    fontSize: 13,
    lineHeight: 18
  },
  checkoutBarButton: {
    minWidth: 116,
    paddingHorizontal: 16,
    paddingVertical: 13
  },
  checkoutBarButtonText: {
    textAlign: "center",
    fontWeight: "800"
  }
});
