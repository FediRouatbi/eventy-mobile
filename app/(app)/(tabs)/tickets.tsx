import { Link, Redirect } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { Screen } from "@/components/layout/Screen";
import { SectionHeader, Surface } from "@/components/ui/Surface";
import { useAuthSession } from "@/features/auth/session";
import { useMyTicketsQuery } from "@/features/tickets/api";
import { getTicketGroupStatus, groupTicketsBySession } from "@/features/tickets/display";
import { formatEventDate } from "@/features/events/display";
import { useAppTheme } from "@/lib/theme/provider";

export default function TicketsTabScreen() {
  const { colors, radius } = useAppTheme();
  const { session, isHydrating, getFreshAccessToken } = useAuthSession();
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch, error } = useMyTicketsQuery(
    session.isAuthenticated ? session.accessToken : null,
    getFreshAccessToken
  );

  const tickets = data ?? [];
  const groups = useMemo(() => groupTicketsBySession(tickets), [tickets]);
  const hasTickets = groups.length > 0;
  const effectiveExpandedGroupId = expandedGroupId ?? groups[0]?.id ?? null;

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
          <Text style={[styles.kicker, { color: colors.primary }]}>Tickets</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Your entry wallet</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            View your ticket codes, check entry status, and keep everything ready for the event.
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
              {isLoading ? "Refreshing..." : "Refresh tickets"}
            </Text>
          </Pressable>
        </Surface>

        <SectionHeader
          title="Ready to use"
          subtitle="Open any ticket group to view the QR codes for entry."
          rightLabel={`${groups.length} group${groups.length === 1 ? "" : "s"}`}
        />

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading your tickets...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.feedbackCard}>
            <Text style={[styles.errorTitle, { color: colors.destructive }]}>Could not load tickets.</Text>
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

        {!isLoading && !isError && !hasTickets ? (
          <Surface style={styles.feedbackCard} tone="muted">
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No tickets yet</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              Find an event and your QR codes will appear here as soon as checkout succeeds.
            </Text>
            <Link href="/(app)/(tabs)/events" asChild>
              <Pressable style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
                <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Browse events</Text>
              </Pressable>
            </Link>
          </Surface>
        ) : null}

        {!isLoading && !isError
          ? groups.map((group) => {
              const status = getTicketGroupStatus(group);
              const isExpanded = effectiveExpandedGroupId === group.id;

              return (
                <Surface key={group.id} style={styles.groupCard}>
                  <View style={styles.groupHeader}>
                    <View style={styles.groupHeaderText}>
                      <Text style={[styles.groupTitle, { color: colors.foreground }]}>{group.event_title}</Text>
                      <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                        {formatEventDate(group.session_starts_at)}
                      </Text>
                      <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                        Order {group.order_number} - {group.order_status}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
                      <Text style={[styles.statusText, { color: colors.accentForeground }]}>{status.label}</Text>
                    </View>
                  </View>

                  <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                    Buyer: {group.customer_name} - {group.customer_email}
                  </Text>
                  <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                    {group.tickets.length} ticket{group.tickets.length === 1 ? "" : "s"}
                    {status.checkedInCount > 0 ? ` - ${status.checkedInCount}/${group.tickets.length} checked in` : ""}
                  </Text>

                  <Pressable
                    onPress={() => {
                      setExpandedGroupId((current) => (current === group.id ? null : group.id));
                    }}
                    style={[
                      styles.expandButton,
                      {
                        backgroundColor: isExpanded ? colors.foreground : colors.primary,
                        borderRadius: radius.md
                      }
                    ]}
                  >
                    <Text style={[styles.expandButtonText, { color: isExpanded ? colors.background : colors.primaryForeground }]}>
                      {isExpanded ? "Hide ticket codes" : "Show ticket codes"}
                    </Text>
                  </Pressable>

                  {isExpanded
                    ? group.tickets.map((ticket, index) => (
                        <Surface key={ticket.id} style={styles.ticketRow} tone="accent">
                          <Text style={[styles.ticketStatus, { color: ticket.checked_in_at ? colors.mutedForeground : colors.primary }]}>
                            {ticket.checked_in_at ? "Checked in" : "Ready to scan"}
                          </Text>
                          <Text style={[styles.ticketName, { color: colors.foreground }]}>
                            {ticket.ticket_type_name} ({index + 1}/{group.tickets.length})
                          </Text>
                          <View style={styles.qrWrap}>
                            <View
                              style={[
                                styles.qrCard,
                                {
                                  borderColor: colors.border,
                                  borderRadius: radius.md,
                                  backgroundColor: "#ffffff"
                                }
                              ]}
                            >
                              <QRCode value={ticket.code} size={196} backgroundColor="#ffffff" color="#111111" />
                            </View>
                          </View>
                          <Text style={[styles.ticketCode, { color: colors.primary }]}>{ticket.code}</Text>
                          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                            {ticket.checked_in_at
                              ? `Checked in: ${formatEventDate(ticket.checked_in_at)}`
                              : "Status: valid and ready to scan at entry"}
                          </Text>
                        </Surface>
                      ))
                    : null}
                </Surface>
              );
            })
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
  groupCard: {
    gap: 9
  },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    flexWrap: "wrap"
  },
  groupHeaderText: {
    flex: 1,
    gap: 2
  },
  groupTitle: {
    fontSize: 20,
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
  expandButton: {
    paddingHorizontal: 12,
    paddingVertical: 11
  },
  expandButtonText: {
    textAlign: "center",
    fontWeight: "700"
  },
  ticketRow: {
    alignItems: "center",
    gap: 8
  },
  qrWrap: {
    marginTop: 4,
    alignItems: "center"
  },
  qrCard: {
    borderWidth: 1,
    padding: 14
  },
  ticketStatus: {
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1
  },
  ticketName: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  },
  ticketCode: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  }
});
