import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";

export type PublicEventSession = {
  id: string;
  starts_at: string;
  ends_at: string;
  sales_starts_at?: string | null;
  sales_ends_at?: string | null;
  status: "scheduled" | "completed" | "cancelled";
  ticket_types?: Array<{
    id: string;
    name: string;
    description?: string;
    price: number;
    quantity: number;
    max_per_order: number;
  }> | null;
};

export type EventCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url?: string;
};

export type PublicEvent = {
  id: string;
  organizer_id: string;
  organizer_name: string;
  organizer_slug: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  venue_name: string;
  venue_address: string;
  city: string;
  country: string;
  banner_url?: string;
  poster_url?: string;
  currency: string;
  price_from: number;
  tickets_left: number;
  next_session_starts_at?: string;
};

export type PublicEventDetail = PublicEvent & {
  sessions: PublicEventSession[];
};

export async function listPublicEvents() {
  return apiRequest<PublicEvent[]>("/v1/public/events", {
    method: "GET"
  });
}

export async function listEventCategories() {
  return apiRequest<EventCategory[]>("/v1/categories", {
    method: "GET"
  });
}

export async function getPublicEventById(eventId: string) {
  return apiRequest<PublicEventDetail>(`/v1/public/events/${encodeURIComponent(eventId)}`, {
    method: "GET"
  });
}

export function useEventCategoriesQuery() {
  return useQuery({
    queryKey: ["public", "categories"],
    queryFn: listEventCategories,
    staleTime: 5 * 60_000
  });
}

export function usePublicEventsQuery() {
  return useQuery({
    queryKey: ["public", "events"],
    queryFn: listPublicEvents,
    staleTime: 30_000
  });
}

export function usePublicEventDetailQuery(eventId: string) {
  return useQuery({
    queryKey: ["public", "events", eventId],
    queryFn: () => getPublicEventById(eventId),
    enabled: Boolean(eventId),
    staleTime: 30_000
  });
}
