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
  View
} from "react-native";

import { Screen } from "@/components/layout/Screen";
import { EmptyState, SectionHeader, StatBadge, Surface } from "@/components/ui/Surface";
import { useEventCategoriesQuery, usePublicEventsQuery } from "@/features/events/api";
import { formatEventDate, formatPrice } from "@/features/events/display";
import { useAuthSession } from "@/features/auth/session";
import { useAppTheme } from "@/lib/theme/provider";

function getEventImage(event: { banner_url?: string; poster_url?: string }) {
  return event.banner_url || event.poster_url || "";
}

export default function HomeScreen() {
  const { colors, radius } = useAppTheme();
  const { session } = useAuthSession();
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

  const upcomingCount = safeEvents.filter((event) => Boolean(event.next_session_starts_at)).length;
  const affordableCount = safeEvents.filter((event) => event.price_from <= 2500).length;
  const greeting = session.isAuthenticated ? `Welcome back, ${session.userName ?? "friend"}` : "Plan your next night out";

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={eventsLoading}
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
          <Text style={[styles.kicker, { color: colors.primary }]}>Discover with confidence</Text>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>{greeting}</Text>
          <Text style={[styles.heroSubtitle, { color: colors.mutedForeground }]}>
            Explore featured events, browse by category, and open details to book tickets in a few taps.
          </Text>

          <View style={styles.statsRow}>
            <StatBadge label="Live events" value={String(safeEvents.length)} />
            <StatBadge label="Categories" value={String(categoryStats.length)} />
            <StatBadge label="Budget picks" value={String(affordableCount)} />
          </View>

          <View style={styles.quickActions}>
            <Link href="/(app)/(tabs)/events" asChild>
              <Pressable
                style={[styles.primaryAction, { backgroundColor: colors.primary, borderRadius: radius.md }]}
              >
                <Text style={[styles.primaryActionText, { color: colors.primaryForeground }]}>Browse events</Text>
              </Pressable>
            </Link>
            <Link href={session.isAuthenticated ? "/(app)/(tabs)/tickets" : "/(auth)/login"} asChild>
              <Pressable
                style={[styles.secondaryAction, { borderColor: colors.border, borderRadius: radius.md }]}
              >
                <Text style={[styles.secondaryActionText, { color: colors.foreground }]}>
                  {session.isAuthenticated ? "My tickets" : "Login"}
                </Text>
              </Pressable>
            </Link>
          </View>

          {heroEvent ? (
            <Link asChild href={{ pathname: "/(app)/events/[eventId]", params: { eventId: heroEvent.id } }}>
              <Pressable style={[styles.heroFeature, { backgroundColor: colors.accent, borderRadius: radius.lg }]}>
                {getEventImage(heroEvent) ? (
                  <Image source={{ uri: getEventImage(heroEvent) }} style={[styles.heroMediaImage, { borderRadius: radius.md }]} />
                ) : (
                    <View style={[styles.heroMediaFallback, { backgroundColor: colors.muted, borderRadius: radius.md }]} />
                )}
                <View style={styles.heroFeatureBody}>
                  <Text style={[styles.heroFeatureEyebrow, { color: colors.primary }]}>Featured pick</Text>
                  <Text numberOfLines={2} style={[styles.heroFeatureTitle, { color: colors.foreground }]}>
                    {heroEvent.title}
                  </Text>
                  <Text style={[styles.heroFeatureMeta, { color: colors.mutedForeground }]}>
                    {heroEvent.city}, {heroEvent.country} - {formatEventDate(heroEvent.next_session_starts_at)}
                  </Text>
                  <Text numberOfLines={2} style={[styles.heroFeatureSummary, { color: colors.mutedForeground }]}>
                    {heroEvent.summary}
                  </Text>
                  <Text style={[styles.heroFeaturePrice, { color: colors.primary }]}>
                    From {formatPrice(heroEvent.price_from, heroEvent.currency)}
                  </Text>
                </View>
              </Pressable>
            </Link>
          ) : null}
        </Surface>

        <SectionHeader
          title="Explore by mood"
          subtitle="Filter events by category to find the right vibe faster."
          rightLabel={`${upcomingCount} upcoming`}
        />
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
            <Text style={[styles.chipText, { color: activeCategory === "all" ? colors.primaryForeground : colors.foreground }]}>
              All events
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

        <SectionHeader
          title="Featured now"
          subtitle="Popular picks happening soon."
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>
          {featuredEvents.length === 0 && !eventsLoading ? (
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No featured events yet.</Text>
          ) : null}
          {featuredEvents.map((event) => (
            <Link asChild href={{ pathname: "/(app)/events/[eventId]", params: { eventId: event.id } }} key={event.id}>
              <Pressable style={styles.featureCardWrap}>
                <Surface style={styles.featureCard} tone="accent">
                  {getEventImage(event) ? (
                    <Image source={{ uri: getEventImage(event) }} style={[styles.featureImage, { borderRadius: radius.md }]} />
                  ) : (
                    <View style={[styles.imageFallback, { backgroundColor: colors.muted, borderRadius: radius.md }]} />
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
                  <Text style={[styles.featurePrice, { color: colors.primary }]}>
                    From {formatPrice(event.price_from, event.currency)}
                  </Text>
                </Surface>
              </Pressable>
            </Link>
          ))}
        </ScrollView>

        <SectionHeader
          title="Upcoming in focus"
          subtitle="See what is coming up next and compare details at a glance."
          rightLabel={`${filteredEvents.length} results`}
        />

        {eventsLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading events...</Text>
          </View>
        ) : null}

        {eventsError ? (
          <Surface style={styles.feedbackCard}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>Could not load events.</Text>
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

        {!eventsLoading && !eventsError && filteredEvents.length === 0 ? (
          <EmptyState
            title="No events in this category yet"
            message="Reset the filter or browse all events to keep discovering what is coming up next."
            actionLabel="Show all events"
            onAction={() => setActiveCategory("all")}
          />
        ) : null}

        {!eventsLoading && !eventsError
          ? filteredEvents.map((event) => (
              <Link asChild href={{ pathname: "/(app)/events/[eventId]", params: { eventId: event.id } }} key={event.id}>
                <Pressable>
                  <Surface style={styles.listCard}>
                    <View style={styles.listTopRow}>
                      {getEventImage(event) ? (
                        <Image source={{ uri: getEventImage(event) }} style={[styles.listImage, { borderRadius: radius.md }]} />
                      ) : (
                        <View style={[styles.listImageFallback, { backgroundColor: colors.accent, borderRadius: radius.md }]} />
                      )}
                      <View style={styles.listTextCol}>
                        <Text numberOfLines={2} style={[styles.listTitle, { color: colors.foreground }]}>
                          {event.title}
                        </Text>
                        <Text style={[styles.listMeta, { color: colors.mutedForeground }]}>
                          {event.city}, {event.country}
                        </Text>
                        <Text style={[styles.listMeta, { color: colors.mutedForeground }]}>
                          {event.category_name} - {formatEventDate(event.next_session_starts_at)}
                        </Text>
                      </View>
                    </View>
                    <Text numberOfLines={2} style={[styles.listSummary, { color: colors.mutedForeground }]}>
                      {event.summary}
                    </Text>
                    <View style={styles.listBottomRow}>
                      <Text style={[styles.listHint, { color: colors.primary }]}>Open details and book</Text>
                      <Text style={[styles.featurePrice, { color: colors.primary }]}>
                        {formatPrice(event.price_from, event.currency)}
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
    gap: 16
  },
  heroCard: {
    gap: 14
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  heroTitle: {
    fontSize: 31,
    fontWeight: "700",
    lineHeight: 38
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 22
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  primaryAction: {
    flex: 1,
    minWidth: 136,
    paddingVertical: 13,
    paddingHorizontal: 14
  },
  primaryActionText: {
    textAlign: "center",
    fontWeight: "700"
  },
  secondaryAction: {
    flex: 1,
    minWidth: 136,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14
  },
  secondaryActionText: {
    textAlign: "center",
    fontWeight: "600"
  },
  heroFeature: {
    padding: 12,
    gap: 12
  },
  heroMediaImage: {
    width: "100%",
    height: 188,
    resizeMode: "cover"
  },
  heroMediaFallback: {
    width: "100%",
    height: 188
  },
  heroFeatureBody: {
    gap: 4
  },
  heroFeatureEyebrow: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1
  },
  heroFeatureTitle: {
    fontSize: 22,
    fontWeight: "700"
  },
  heroFeatureMeta: {
    fontSize: 13
  },
  heroFeatureSummary: {
    fontSize: 13,
    lineHeight: 19
  },
  heroFeaturePrice: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "700"
  },
  chipRail: {
    paddingRight: 10,
    gap: 8
  },
  chip: {
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  chipText: {
    fontWeight: "600",
    fontSize: 13
  },
  horizontalRail: {
    paddingRight: 10,
    gap: 12
  },
  featureCardWrap: {
    width: 252
  },
  featureCard: {
    gap: 6
  },
  featureImage: {
    width: "100%",
    height: 142,
    resizeMode: "cover"
  },
  imageFallback: {
    width: "100%",
    height: 142
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: "700"
  },
  featureMeta: {
    fontSize: 13
  },
  featurePrice: {
    fontSize: 14,
    fontWeight: "700"
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 18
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
  emptyText: {
    fontSize: 14,
    lineHeight: 20
  },
  listCard: {
    gap: 10
  },
  listTopRow: {
    flexDirection: "row",
    gap: 10
  },
  listImage: {
    width: 106,
    height: 92,
    resizeMode: "cover"
  },
  listImageFallback: {
    width: 106,
    height: 92
  },
  listTextCol: {
    flex: 1,
    gap: 3
  },
  listTitle: {
    fontSize: 18,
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
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8
  },
  listHint: {
    fontSize: 13,
    fontWeight: "700"
  }
});
