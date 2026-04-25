import { Link, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { usePublicEventDetailQuery } from "@/features/events/api";
import { formatEventDate, formatPrice } from "@/features/events/display";
import { useAppTheme } from "@/lib/theme/provider";

function getEventImage(event: { banner_url?: string; poster_url?: string }) {
  return event.banner_url || event.poster_url || "";
}

export default function EventDetailsScreen() {
  const { colors, radius } = useAppTheme();
  const params = useLocalSearchParams<{ eventId?: string }>();
  const eventId = typeof params.eventId === "string" ? params.eventId : "";

  const { data, isLoading, isError, refetch } = usePublicEventDetailQuery(eventId);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Link href="/(app)/events" asChild>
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
          <View style={styles.centerBlock}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>Could not load this event.</Text>
            <Pressable
              onPress={() => {
                void refetch();
              }}
              style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}
            >
              <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {!isLoading && !isError && data ? (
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
            {getEventImage(data) ? (
              <Image source={{ uri: getEventImage(data) }} style={[styles.heroImage, { borderRadius: radius.md }]} />
            ) : (
              <View style={[styles.heroFallback, { backgroundColor: colors.secondary, borderRadius: radius.md }]} />
            )}

            <Text style={[styles.title, { color: colors.foreground }]}>{data.title}</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {data.city}, {data.country} · {data.venue_name}
            </Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {data.category_name} · Organized by {data.organizer_name}
            </Text>
            <Text style={[styles.price, { color: colors.primary }]}>
              From {formatPrice(data.price_from, data.currency)}
            </Text>
            <Text style={[styles.summary, { color: colors.mutedForeground }]}>{data.description}</Text>

            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Sessions</Text>
            {(data.sessions ?? []).length === 0 ? (
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>No sessions yet.</Text>
            ) : (
              (data.sessions ?? []).map((session) => (
                <View
                  key={session.id}
                  style={[
                    styles.sessionCard,
                    {
                      borderColor: colors.border,
                      borderRadius: radius.md
                    }
                  ]}
                >
                  <Text style={[styles.sessionDate, { color: colors.foreground }]}>
                    {formatEventDate(session.starts_at)}
                  </Text>
                  <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                    Ends: {formatEventDate(session.ends_at)}
                  </Text>
                  <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                    Ticket types: {(session.ticket_types ?? []).length}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 36,
    gap: 12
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
  card: {
    borderWidth: 1,
    padding: 14,
    gap: 8
  },
  heroImage: {
    width: "100%",
    height: 220,
    resizeMode: "cover"
  },
  heroFallback: {
    width: "100%",
    height: 220
  },
  title: {
    fontSize: 30,
    fontWeight: "700"
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 20,
    fontWeight: "700"
  },
  metaText: {
    fontSize: 14,
    lineHeight: 20
  },
  summary: {
    fontSize: 14,
    lineHeight: 22
  },
  price: {
    fontWeight: "700"
  },
  sessionCard: {
    borderWidth: 1,
    padding: 12,
    gap: 2
  },
  sessionDate: {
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
    fontWeight: "700"
  }
});
