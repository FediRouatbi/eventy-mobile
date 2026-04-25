import { useMemo, useState } from "react";
import { Link } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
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

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.foreground }]}>All Events</Text>

        <View style={[styles.searchWrap, { borderColor: colors.input, borderRadius: radius.md }]}>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setSearch}
            placeholder="Search title, city, category, organizer..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground }]}
            underlineColorAndroid="transparent"
            value={search}
          />
        </View>

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading events...</Text>
          </View>
        ) : null}

        {isError ? (
          <View style={styles.centerBlock}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>We could not load events right now.</Text>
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

        {!isLoading && !isError && filtered.length === 0 ? (
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>No events match this search.</Text>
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
                <Pressable
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderRadius: radius.lg
                    }
                  ]}
                >
                  {getEventImage(event) ? (
                    <Image source={{ uri: getEventImage(event) }} style={[styles.cardImage, { borderRadius: radius.md }]} />
                  ) : (
                    <View style={[styles.cardImageFallback, { backgroundColor: colors.secondary, borderRadius: radius.md }]} />
                  )}
                  <Text style={[styles.cardTitle, { color: colors.foreground }]}>{event.title}</Text>
                  <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
                    {event.city}, {event.country} - {event.category_name}
                  </Text>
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
    gap: 12
  },
  title: {
    fontSize: 30,
    fontWeight: "700"
  },
  searchWrap: {
    borderWidth: 1
  },
  searchInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "transparent",
    borderWidth: 0
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24
  },
  metaText: {
    fontSize: 14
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
  },
  card: {
    borderWidth: 1,
    padding: 12,
    gap: 7
  },
  cardImage: {
    width: "100%",
    height: 174,
    resizeMode: "cover"
  },
  cardImageFallback: {
    width: "100%",
    height: 174
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: "700"
  },
  cardMeta: {
    fontSize: 13
  },
  cardSummary: {
    fontSize: 13,
    lineHeight: 19
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8
  },
  price: {
    fontSize: 14,
    fontWeight: "700"
  }
});
