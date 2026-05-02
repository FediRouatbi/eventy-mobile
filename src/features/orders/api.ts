import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";

export type CheckoutOrderItem = {
  event_title: string;
  ticket_type_name: string;
  quantity: number;
  unit_price: number;
  currency: string;
  session_starts_at: string;
  session_ends_at: string;
  session_id: string;
  ticket_type_id: string;
};

export type CheckoutOrder = {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  currency: string;
  customer_name: string;
  customer_email: string;
  created_at: string;
  updated_at: string;
  paid_at?: string | null;
  expires_at?: string | null;
  tickets_emailed_at?: string | null;
  items: CheckoutOrderItem[];
};

export async function listMyCheckoutOrders(accessToken: string, limit = 20) {
  const query = `?limit=${encodeURIComponent(String(limit))}`;
  return apiRequest<CheckoutOrder[]>(`/v1/orders${query}`, {
    method: "GET",
    accessToken
  });
}

export async function getMyCheckoutOrderById(orderId: string, accessToken: string) {
  return apiRequest<CheckoutOrder>(`/v1/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    accessToken
  });
}

async function resolveAccessToken(accessToken?: string | null, getFreshAccessToken?: () => Promise<string>) {
  if (getFreshAccessToken) {
    return getFreshAccessToken();
  }

  if (!accessToken) {
    throw new Error("You need to sign in again.");
  }

  return accessToken;
}

export function useMyCheckoutOrdersQuery(
  accessToken?: string | null,
  limit = 20,
  getFreshAccessToken?: () => Promise<string>
) {
  return useQuery({
    queryKey: ["me", "orders", accessToken, limit],
    queryFn: async () => listMyCheckoutOrders(await resolveAccessToken(accessToken, getFreshAccessToken), limit),
    enabled: Boolean(accessToken),
    staleTime: 10_000
  });
}

export function useMyCheckoutOrderByIdQuery(
  orderId?: string | null,
  accessToken?: string | null,
  getFreshAccessToken?: () => Promise<string>
) {
  return useQuery({
    queryKey: ["me", "orders", "detail", orderId, accessToken],
    queryFn: async () => getMyCheckoutOrderById(orderId as string, await resolveAccessToken(accessToken, getFreshAccessToken)),
    enabled: Boolean(orderId && accessToken),
    staleTime: 10_000
  });
}
