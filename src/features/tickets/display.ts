import { Ticket } from "@/features/tickets/api";

export type TicketGroup = {
  id: string;
  order_id: string;
  order_number: string;
  order_status: string;
  event_title: string;
  session_id: string;
  session_starts_at: string;
  session_ends_at: string;
  customer_name: string;
  customer_email: string;
  tickets: Ticket[];
};

export function groupTicketsBySession(tickets: Ticket[]) {
  const groups = new Map<string, TicketGroup>();

  for (const ticket of tickets) {
    const key = `${ticket.order_id}:${ticket.event_id}:${ticket.session_id}`;
    const existing = groups.get(key);

    if (existing) {
      existing.tickets.push(ticket);
      continue;
    }

    groups.set(key, {
      id: key,
      order_id: ticket.order_id,
      order_number: ticket.order_number,
      order_status: ticket.order_status,
      event_title: ticket.event_title,
      session_id: ticket.session_id,
      session_starts_at: ticket.session_starts_at,
      session_ends_at: ticket.session_ends_at,
      customer_name: ticket.customer_name,
      customer_email: ticket.customer_email,
      tickets: [ticket]
    });
  }

  return Array.from(groups.values()).map((group) => ({
    ...group,
    tickets: group.tickets.slice().sort((a, b) => a.code.localeCompare(b.code))
  }));
}

export function getTicketGroupStatus(group: TicketGroup) {
  const checkedInCount = group.tickets.filter((ticket) => Boolean(ticket.checked_in_at)).length;

  if (checkedInCount === 0) {
    return {
      label: "Valid",
      tone: "default" as const,
      checkedInCount
    };
  }

  if (checkedInCount === group.tickets.length) {
    return {
      label: "Checked in",
      tone: "checked" as const,
      checkedInCount
    };
  }

  return {
    label: "Partially checked",
    tone: "partial" as const,
    checkedInCount
  };
}
