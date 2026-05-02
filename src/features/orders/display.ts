import { CheckoutOrder } from "@/features/orders/api";

export function formatOrderTotal(amount: number, currency: string) {
  const rounded = Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
  return `${rounded} ${currency}`;
}

export function summarizeOrderItems(order: CheckoutOrder, maxItems = 2) {
  const chunks = order.items
    .slice(0, maxItems)
    .map((item) => `${item.quantity} x ${item.ticket_type_name}`);

  if (order.items.length > maxItems) {
    chunks.push("...");
  }

  return chunks.join(" - ");
}
