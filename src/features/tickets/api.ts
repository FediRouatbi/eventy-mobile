import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";

export type Ticket = {
  id: string;
  order_id: string;
  order_number: string;
  order_status: string;
  event_id: string;
  event_title: string;
  session_id: string;
  session_starts_at: string;
  session_ends_at: string;
  customer_name: string;
  customer_email: string;
  ticket_type_name: string;
  code: string;
  checked_in_at?: string | null;
};

export async function listMyTickets(accessToken: string, limit = 100) {
  const query = `?limit=${encodeURIComponent(String(limit))}`;
  return apiRequest<Ticket[]>(`/v1/tickets${query}`, {
    method: "GET",
    accessToken
  });
}

export function useMyTicketsQuery(accessToken?: string | null, getFreshAccessToken?: () => Promise<string>) {
  return useQuery({
    queryKey: ["me", "tickets", accessToken],
    queryFn: async () => listMyTickets(getFreshAccessToken ? await getFreshAccessToken() : (accessToken as string)),
    enabled: Boolean(accessToken),
    staleTime: 10_000
  });
}
