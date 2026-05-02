import { apiRequest } from "@/lib/api/client";

type UpsertReservationInput = {
  reservation_id?: string;
  reservation_token?: string;
  items: Array<{
    ticket_type_id: string;
    quantity: number;
  }>;
};

type ReservationItem = {
  ticket_type_id: string;
  quantity: number;
};

type ReservationPayload = {
  id: string;
  token: string;
  expires_at: string;
  items: ReservationItem[];
};

type CreateCheckoutOrderInput = {
  reservation_id: string;
  reservation_token: string;
  customer_name: string;
  customer_email: string;
};

type CheckoutOrderPayload = {
  id: string;
  token: string;
  order_number: string;
};

type StripeCheckoutSessionPayload = {
  checkout_url: string;
};

export function upsertReservation(input: UpsertReservationInput) {
  return apiRequest<ReservationPayload>("/v1/public/reservations", {
    method: "POST",
    body: input
  });
}

export function createCheckoutOrder(input: CreateCheckoutOrderInput) {
  return apiRequest<CheckoutOrderPayload>("/v1/public/checkout-orders", {
    method: "POST",
    body: input
  });
}

export function createStripeCheckoutSession(
  orderId: string,
  orderToken: string,
  options?: {
    success_url?: string;
    cancel_url?: string;
  }
) {
  return apiRequest<StripeCheckoutSessionPayload>(`/v1/public/checkout-orders/${encodeURIComponent(orderId)}/stripe-session`, {
    method: "POST",
    body: {
      order_token: orderToken,
      success_url: options?.success_url,
      cancel_url: options?.cancel_url
    }
  });
}
