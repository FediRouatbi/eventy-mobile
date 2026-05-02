import { useMemo, useState } from "react";
import { Link } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Screen } from "@/components/layout/Screen";
import { EmptyState, SectionHeader, Surface } from "@/components/ui/Surface";
import { usePublicEventsQuery } from "@/features/events/api";
import { formatEventDate, formatPrice } from "@/features/events/display";
import { useAppTheme } from "@/lib/theme/provider";

function getEventImage(event: { banner_url?: string; poster_url?: string }) {
  return event.banner_url || event.poster_url || "";
}

export default function EventsListScreen() {
  const { colors, radius } = useAppTheme();
  const { data, isLoading, isError, refetch } = usePublicEventsQuery();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    const events = data ?? [];
    if (!value) {
      return events;
    }

    return events.filter((event) => {
      return (
        event.title.toLowerCase().includes(value) ||
        event.city.toLowerCase().includes(value) ||
        event.category_name.toLowerCase().includes(value) ||
        event.organizer_name.toLowerCase().includes(value)
      );
    });
  }, [data, search]);

  const cities = useMemo(() => {
    return Array.from(new Set((data ?? []).map((event) => event.city))).slice(0, 3);
  }, [data]);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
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
          <Text style={[styles.kicker, { color: colors.primary }]}>Events directory</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>Find your next event</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Search by title, city, category, or organizer to quickly discover events that match what you want.
          </Text>

          <View style={[styles.searchWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              enterKeyHint="search"
              onChangeText={setSearch}
              placeholder="Search title, city, category, organizer..."
              placeholderTextColor={colors.mutedForeground}
              style={[styles.searchInput, { color: colors.foreground }]}
              underlineColorAndroid="transparent"
              value={search}
            />
          </View>

          <View style={styles.insightRow}>
            <Text style={[styles.insightText, { color: colors.foreground }]}>
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </Text>
            <Text style={[styles.insightMeta, { color: colors.mutedForeground }]}>
              Popular cities: {cities.join(", ") || "loading"}
            </Text>
          </View>
        </Surface>

        <SectionHeader
          title="Browse all events"
          subtitle="Compare date, location, and price before opening full details."
        />

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading events...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.feedbackCard}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>We could not load events right now.</Text>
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

        {!isLoading && !isError && filtered.length === 0 ? (
          <EmptyState
            title="No events match this search"
            message="Try a city, category, or organizer name, or clear the search to keep exploring."
            actionLabel="Clear search"
            onAction={() => setSearch("")}
          />
        ) : null}

        {!isLoading && !isError
          ? filtered.map((event) => (
              <Link
                asChild
                href={{
                  pathname: "/(app)/events/[eventId]",
                  params: { eventId: event.id }
                }}
                key={event.id}
              >
                <Pressable>
                  <Surface style={styles.card}>
                    {getEventImage(event) ? (
                      <Image source={{ uri: getEventImage(event) }} style={[styles.cardImage, { borderRadius: radius.md }]} />
                    ) : (
                      <View style={[styles.cardImageFallback, { backgroundColor: colors.accent, borderRadius: radius.md }]} />
                    )}
                    <View style={styles.cardHeader}>
                      <View style={styles.cardText}>
                        <Text style={[styles.cardTitle, { color: colors.foreground }]}>{event.title}</Text>
                        <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
                          {event.city}, {event.country} - {event.category_name}
                        </Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: colors.accent, borderRadius: radius.md }]}>
                        <Text style={[styles.badgeText, { color: colors.accentForeground }]}>Live</Text>
                      </View>
                    </View>
                    <Text numberOfLines={2} style={[styles.cardSummary, { color: colors.mutedForeground }]}>
                      {event.summary}
                    </Text>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
                        {formatEventDate(event.next_session_starts_at)}
                      </Text>
                      <Text style={[styles.price, { color: colors.primary }]}>
                        From {formatPrice(event.price_from, event.currency)}
                      </Text>
                    </View>
                  </Surface>
                </Pressable>
              </Link>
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
    letterSpacing: 1.1
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    lineHeight: 36
  },
  body: {
    fontSize: 14,
    lineHeight: 21
  },
  searchWrap: {
    borderWidth: 1
  },
  searchInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: "transparent",
    borderWidth: 0
  },
  insightRow: {
    gap: 2
  },
  insightText: {
    fontSize: 18,
    fontWeight: "700"
  },
  insightMeta: {
    fontSize: 13
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24
  },
  metaText: {
    fontSize: 14
  },
  feedbackCard: {
    gap: 8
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
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700"
  },
  card: {
    gap: 9
  },
  cardImage: {
    width: "100%",
    height: 186,
    resizeMode: "cover"
  },
  cardImageFallback: {
    width: "100%",
    height: 186
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    flexWrap: "wrap"
  },
  cardText: {
    flex: 1,
    gap: 3
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: "700"
  },
  cardMeta: {
    fontSize: 13
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700"
  },
  cardSummary: {
    fontSize: 13,
    lineHeight: 19
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8
  },
  price: {
    fontSize: 14,
    fontWeight: "700"
  }
});
