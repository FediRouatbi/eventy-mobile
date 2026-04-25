import { useMemo, useState } from "react";
import { Link } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { useEventCategoriesQuery, usePublicEventsQuery } from "@/features/events/api";
import { formatEventDate, formatPrice } from "@/features/events/display";
import { useAppTheme } from "@/lib/theme/provider";

function getEventImage(event: { banner_url?: string; poster_url?: string }) {
  return event.banner_url || event.poster_url || "";
}

export default function HomeScreen() {
  const { colors, radius } = useAppTheme();
  const {
    data: events,
    isLoading: eventsLoading,
    isError: eventsError,
    refetch
  } = usePublicEventsQuery();
  const { data: categories } = useEventCategoriesQuery();
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const safeEvents = events ?? [];
  const featuredEvents = safeEvents.slice(0, 5);
  const heroEvent = featuredEvents[0];

  const categoryStats = useMemo(() => {
    const safeCategories = categories ?? [];
    return safeCategories.map((category) => ({
      ...category,
      count: safeEvents.filter((event) => event.category_id === category.id).length
    }));
  }, [categories, safeEvents]);

  const filteredEvents = useMemo(() => {
    if (activeCategory === "all") {
      return safeEvents;
    }

    return safeEvents.filter((event) => event.category_id === activeCategory);
  }, [activeCategory, safeEvents]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.xl
            }
          ]}
        >
          <Text style={[styles.kicker, { color: colors.primary }]}>Event Discovery</Text>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>Find your next event in one flow.</Text>
          <Text style={[styles.heroSubtitle, { color: colors.mutedForeground }]}>Browse featured events, filter by category, and open detailed event pages with sessions and ticket info.</Text>

          {heroEvent ? (
            <Link
              asChild
              href={{ pathname: "/(app)/events/[eventId]", params: { eventId: heroEvent.id } }}
            >
              <Pressable style={styles.heroMediaWrap}>
                {getEventImage(heroEvent) ? (
                  <Image
                    source={{ uri: getEventImage(heroEvent) }}
                    style={[styles.heroMediaImage, { borderRadius: radius.md }]}
                  />
                ) : (
                  <View
                    style={[
                      styles.heroMediaFallback,
                      { borderRadius: radius.md, backgroundColor: colors.secondary }
                    ]}
                  >
                    <Text style={[styles.imageFallbackText, { color: colors.secondaryForeground }]}>Featured event</Text>
                  </View>
                )}
                <View
                  style={[
                    styles.heroMediaOverlay,
                    { borderRadius: radius.md, borderColor: colors.border }
                  ]}
                >
                  <Text numberOfLines={2} style={[styles.heroMediaTitle, { color: colors.primaryForeground }]}>
                    {heroEvent.title}
                  </Text>
                  <Text style={[styles.heroMediaMeta, { color: colors.primaryForeground }]}>
                    {heroEvent.city}, {heroEvent.country} - {heroEvent.category_name}
                  </Text>
                </View>
              </Pressable>
            </Link>
          ) : null}

          <Link href="/(app)/events" asChild>
            <Pressable style={[styles.heroButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}>
              <Text style={[styles.heroButtonText, { color: colors.primaryForeground }]}>Open full events directory</Text>
            </Pressable>
          </Link>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Featured now</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>
          {featuredEvents.length === 0 && !eventsLoading ? (
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No featured events yet.</Text>
          ) : null}

          {featuredEvents.map((event) => (
            <Link
              asChild
              href={{ pathname: "/(app)/events/[eventId]", params: { eventId: event.id } }}
              key={event.id}
            >
              <Pressable
                style={[
                  styles.featureCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: radius.lg
                  }
                ]}
              >
                {getEventImage(event) ? (
                  <Image source={{ uri: getEventImage(event) }} style={[styles.featureImage, { borderRadius: radius.md }]} />
                ) : (
                  <View style={[styles.imageFallback, { backgroundColor: colors.secondary, borderRadius: radius.md }]}>
                    <Text style={[styles.imageFallbackText, { color: colors.secondaryForeground }]}>No image</Text>
                  </View>
                )}
                <Text numberOfLines={2} style={[styles.featureTitle, { color: colors.foreground }]}>
                  {event.title}
                </Text>
                <Text style={[styles.featureMeta, { color: colors.mutedForeground }]}>
                  {event.city} - {event.category_name}
                </Text>
                <Text style={[styles.featureMeta, { color: colors.mutedForeground }]}>
                  {formatEventDate(event.next_session_starts_at)}
                </Text>
                <Text style={[styles.featurePrice, { color: colors.primary }]}>From {formatPrice(event.price_from, event.currency)}</Text>
              </Pressable>
            </Link>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Categories</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
          <Pressable
            onPress={() => setActiveCategory("all")}
            style={[
              styles.chip,
              {
                borderColor: activeCategory === "all" ? colors.primary : colors.border,
                backgroundColor: activeCategory === "all" ? colors.primary : colors.card,
                borderRadius: radius.md
              }
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: activeCategory === "all" ? colors.primaryForeground : colors.foreground }
              ]}
            >
              All ({safeEvents.length})
            </Text>
          </Pressable>
          {categoryStats.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => setActiveCategory(category.id)}
              style={[
                styles.chip,
                {
                  borderColor: activeCategory === category.id ? colors.primary : colors.border,
                  backgroundColor: activeCategory === category.id ? colors.primary : colors.card,
                  borderRadius: radius.md
                }
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: activeCategory === category.id ? colors.primaryForeground : colors.foreground }
                ]}
              >
                {category.name} ({category.count})
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming in this category</Text>
        </View>

        {eventsLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading events...</Text>
          </View>
        ) : null}

        {eventsError ? (
          <View style={styles.centerBlock}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>Could not load events.</Text>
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

        {!eventsLoading && !eventsError && filteredEvents.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No events in this category yet.</Text>
        ) : null}

        {!eventsLoading && !eventsError
          ? filteredEvents.map((event) => (
              <Link
                asChild
                href={{ pathname: "/(app)/events/[eventId]", params: { eventId: event.id } }}
                key={event.id}
              >
                <Pressable
                  style={[
                    styles.listCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderRadius: radius.lg
                    }
                  ]}
                >
                  <View style={styles.listTopRow}>
                    {getEventImage(event) ? (
                      <Image source={{ uri: getEventImage(event) }} style={[styles.listImage, { borderRadius: radius.md }]} />
                    ) : (
                      <View style={[styles.listImageFallback, { backgroundColor: colors.secondary, borderRadius: radius.md }]} />
                    )}
                    <View style={styles.listTextCol}>
                      <Text numberOfLines={2} style={[styles.listTitle, { color: colors.foreground }]}>
                        {event.title}
                      </Text>
                      <Text style={[styles.listMeta, { color: colors.mutedForeground }]}>
                        {event.city}, {event.country}
                      </Text>
                      <Text style={[styles.listMeta, { color: colors.mutedForeground }]}>{event.category_name}</Text>
                    </View>
                  </View>
                  <Text numberOfLines={2} style={[styles.listSummary, { color: colors.mutedForeground }]}>
                    {event.summary}
                  </Text>
                  <View style={styles.listBottomRow}>
                    <Text style={[styles.listMeta, { color: colors.mutedForeground }]}>
                      {formatEventDate(event.next_session_starts_at)}
                    </Text>
                    <Text style={[styles.featurePrice, { color: colors.primary }]}>
                      {formatPrice(event.price_from, event.currency)}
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
    gap: 14
  },
  heroCard: {
    borderWidth: 1,
    padding: 16,
    gap: 8
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 34
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 21
  },
  heroMediaWrap: {
    marginTop: 10
  },
  heroMediaImage: {
    width: "100%",
    height: 180,
    resizeMode: "cover"
  },
  heroMediaFallback: {
    width: "100%",
    height: 180,
    alignItems: "center",
    justifyContent: "center"
  },
  heroMediaOverlay: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 1,
    backgroundColor: "rgba(0,0,0,0.42)",
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  heroMediaTitle: {
    fontSize: 18,
    fontWeight: "700"
  },
  heroMediaMeta: {
    marginTop: 2,
    fontSize: 12,
    opacity: 0.95
  },
  heroButton: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  heroButtonText: {
    textAlign: "center",
    fontWeight: "700"
  },
  sectionHeader: {
    marginTop: 2
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700"
  },
  horizontalRail: {
    paddingRight: 10,
    gap: 12
  },
  featureCard: {
    width: 250,
    borderWidth: 1,
    padding: 12,
    gap: 5
  },
  featureImage: {
    width: "100%",
    height: 138,
    resizeMode: "cover"
  },
  imageFallback: {
    width: "100%",
    height: 138,
    alignItems: "center",
    justifyContent: "center"
  },
  imageFallbackText: {
    fontWeight: "700"
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 2
  },
  featureMeta: {
    fontSize: 13
  },
  featurePrice: {
    fontSize: 14,
    fontWeight: "700"
  },
  chipRail: {
    paddingRight: 10,
    gap: 8
  },
  chip: {
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 12
  },
  chipText: {
    fontWeight: "600",
    fontSize: 13
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 18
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
  emptyText: {
    fontSize: 14,
    paddingVertical: 8
  },
  listCard: {
    borderWidth: 1,
    padding: 12,
    gap: 8
  },
  listTopRow: {
    flexDirection: "row",
    gap: 10
  },
  listImage: {
    width: 104,
    height: 84,
    resizeMode: "cover"
  },
  listImageFallback: {
    width: 104,
    height: 84
  },
  listTextCol: {
    flex: 1,
    gap: 2
  },
  listTitle: {
    fontSize: 17,
    fontWeight: "700"
  },
  listMeta: {
    fontSize: 13
  },
  listSummary: {
    fontSize: 13,
    lineHeight: 19
  },
  listBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  }
});
