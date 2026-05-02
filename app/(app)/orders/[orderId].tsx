import { Link, Redirect, useLocalSearchParams } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { Surface } from "@/components/ui/Surface";
import { useToast } from "@/components/ui/Toast";
import { useAuthSession } from "@/features/auth/session";
import { formatEventDate } from "@/features/events/display";
import { CheckoutOrder, useMyCheckoutOrderByIdQuery } from "@/features/orders/api";
import { formatOrderTotal } from "@/features/orders/display";
import { getErrorMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/lib/theme/provider";

type TimelineEntry = {
  id: string;
  label: string;
  detail: string;
  done: boolean;
};

function formatDateTimeLabel(value: string | null | undefined) {
  if (!value) {
    return "Not available";
  }

  return new Date(value).toLocaleString();
}

function buildPaymentTimeline(order: CheckoutOrder): TimelineEntry[] {
  return [
    {
      id: "created",
      label: "Order created",
      detail: `We reserved your tickets on ${formatDateTimeLabel(order.created_at)}.`,
      done: true
    },
    {
      id: "payment",
      label: order.paid_at ? "Payment confirmed" : "Payment pending",
      detail: order.paid_at
        ? `Payment was completed on ${formatDateTimeLabel(order.paid_at)}.`
        : `Current status is ${order.status}.`,
      done: Boolean(order.paid_at)
    },
    {
      id: "tickets-emailed",
      label: order.tickets_emailed_at ? "Tickets emailed" : "Receipt ready",
      detail: order.tickets_emailed_at
        ? `Tickets were emailed on ${formatDateTimeLabel(order.tickets_emailed_at)}.`
        : "Your receipt is ready for download as PDF.",
      done: Boolean(order.tickets_emailed_at)
    },
    {
      id: "updated",
      label: "Last update",
      detail: `Order updated on ${formatDateTimeLabel(order.updated_at)}.`,
      done: true
    }
  ];
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildReceiptHtml(order: CheckoutOrder) {
  const rows = order.items
    .map((item) => {
      return `<tr>
        <td style="padding:8px;border-bottom:1px solid #ddd;">${escapeHtml(item.ticket_type_name)}</td>
        <td style="padding:8px;border-bottom:1px solid #ddd;">${escapeHtml(item.event_title)}</td>
        <td style="padding:8px;border-bottom:1px solid #ddd;">${escapeHtml(formatEventDate(item.session_starts_at))}</td>
        <td style="padding:8px;border-bottom:1px solid #ddd;">${item.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #ddd;">${escapeHtml(formatOrderTotal(item.unit_price, item.currency))}</td>
      </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Receipt ${escapeHtml(order.order_number)}</title>
  </head>
  <body style="font-family: Arial, sans-serif; padding: 24px; color: #1f2937;">
    <h1 style="margin:0;">Eventy Receipt</h1>
    <p style="margin:8px 0 0 0;">Order: <strong>${escapeHtml(order.order_number)}</strong></p>
    <p style="margin:4px 0;">Status: ${escapeHtml(order.status)}</p>
    <p style="margin:4px 0;">Customer: ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_email)})</p>
    <p style="margin:4px 0;">Updated: ${escapeHtml(formatDateTimeLabel(order.updated_at))}</p>
    <p style="margin:12px 0; font-size: 18px;"><strong>Total: ${escapeHtml(formatOrderTotal(order.subtotal, order.currency))}</strong></p>

    <h2 style="margin-top:24px;">Items</h2>
    <table style="width:100%; border-collapse: collapse;">
      <thead>
        <tr>
          <th align="left" style="padding:8px;border-bottom:2px solid #ddd;">Ticket</th>
          <th align="left" style="padding:8px;border-bottom:2px solid #ddd;">Event</th>
          <th align="left" style="padding:8px;border-bottom:2px solid #ddd;">Session</th>
          <th align="left" style="padding:8px;border-bottom:2px solid #ddd;">Qty</th>
          <th align="left" style="padding:8px;border-bottom:2px solid #ddd;">Unit price</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  </body>
</html>`;
}

export default function OrderReceiptScreen() {
  const { colors, radius } = useAppTheme();
  const { showLoadingToast, updateToast } = useToast();
  const { session, isHydrating, getFreshAccessToken } = useAuthSession();
  const params = useLocalSearchParams<{ orderId?: string }>();
  const orderId = typeof params.orderId === "string" ? params.orderId : "";
  const [isExporting, setIsExporting] = useState(false);

  const accessToken = session.isAuthenticated ? session.accessToken : null;
  const { data: order, isLoading, isError, error, refetch } = useMyCheckoutOrderByIdQuery(
    orderId,
    accessToken,
    getFreshAccessToken
  );

  if (!isHydrating && !session.isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  async function handleExportPdf() {
    if (!order || isExporting) {
      return;
    }

    setIsExporting(true);
    const toastId = showLoadingToast("Generating your PDF receipt...", "Receipt");

    try {
      const html = buildReceiptHtml(order);
      const result = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType: "application/pdf",
          UTI: "com.adobe.pdf"
        });
        updateToast(toastId, {
          title: "Receipt ready",
          message: "Your PDF receipt is ready to share or save.",
          tone: "success"
        });
      } else {
        updateToast(toastId, {
          title: "Receipt generated",
          message: "PDF receipt generated on this device.",
          tone: "success"
        });
      }
    } catch (exportError) {
      const message = getErrorMessage(exportError, "Could not generate receipt PDF.");
      updateToast(toastId, {
        title: "Receipt failed",
        message,
        tone: "error"
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Link href="/(app)/(tabs)/orders" asChild>
          <Pressable>
            <Text style={[styles.backText, { color: colors.mutedForeground }]}>Back to orders</Text>
          </Pressable>
        </Link>

        {isLoading ? (
          <View style={styles.centerBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Loading receipt...</Text>
          </View>
        ) : null}

        {isError ? (
          <Surface style={styles.errorCard}>
            <Text style={[styles.errorTitle, { color: colors.destructive }]}>Could not load this order.</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}> 
              {error instanceof Error ? error.message : "Please try again."}
            </Text>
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

        {!isLoading && !isError && order ? (
          <Surface style={styles.card}>
            <Text style={[styles.kicker, { color: colors.primary }]}>Receipt</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>{order.order_number}</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Status: {order.status}</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Customer: {order.customer_name} - {order.customer_email}</Text>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Updated: {formatEventDate(order.updated_at)}</Text>
            <Text style={[styles.totalText, { color: colors.primary }]}>{formatOrderTotal(order.subtotal, order.currency)}</Text>

            <View style={styles.actionsRow}>
              <Pressable
                disabled={isExporting}
                onPress={() => {
                  void handleExportPdf();
                }}
                style={[
                  styles.exportButton,
                  {
                    backgroundColor: colors.accent,
                    borderRadius: radius.md,
                    opacity: isExporting ? 0.7 : 1
                  }
                ]}
              >
                <Text style={[styles.exportButtonText, { color: colors.accentForeground }]}>
                  {isExporting ? "Generating PDF..." : "Download PDF receipt"}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Payment timeline</Text>
            {buildPaymentTimeline(order).map((entry) => (
              <View
                key={entry.id}
                style={[
                  styles.timelineItem,
                  {
                    borderColor: colors.border,
                    borderRadius: radius.md
                  }
                ]}
              >
                <Text style={[styles.timelineTitle, { color: colors.foreground }]}>
                  {entry.done ? "Completed" : "Pending"} - {entry.label}
                </Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{entry.detail}</Text>
              </View>
            ))}

            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Items</Text>
            {order.items.map((item) => (
              <View
                key={`${item.session_id}-${item.ticket_type_id}`}
                style={[
                  styles.itemCard,
                  {
                    borderColor: colors.border,
                    borderRadius: radius.md
                  }
                ]}
              >
                <Text style={[styles.itemTitle, { color: colors.foreground }]}>{item.ticket_type_name}</Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{item.event_title}</Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{formatEventDate(item.session_starts_at)}</Text>
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}> 
                  {item.quantity} x {formatOrderTotal(item.unit_price, item.currency)}
                </Text>
              </View>
            ))}
          </Surface>
        ) : null}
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
  backText: {
    fontSize: 14,
    fontWeight: "600"
  },
  centerBlock: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 18
  },
  metaText: {
    fontSize: 13,
    lineHeight: 19
  },
  errorCard: {
    gap: 8
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700"
  },
  retryButton: {
    marginTop: 2,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  retryText: {
    textAlign: "center",
    fontWeight: "700"
  },
  card: {
    gap: 8
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  title: {
    fontSize: 28,
    fontWeight: "700"
  },
  totalText: {
    fontSize: 16,
    fontWeight: "700"
  },
  actionsRow: {
    marginTop: 4
  },
  exportButton: {
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  exportButtonText: {
    textAlign: "center",
    fontWeight: "600"
  },
  sectionTitle: {
    marginTop: 6,
    fontSize: 20,
    fontWeight: "700"
  },
  timelineItem: {
    borderWidth: 1,
    padding: 10,
    gap: 2
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "700"
  },
  itemCard: {
    borderWidth: 1,
    padding: 12,
    gap: 2
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "700"
  }
});
