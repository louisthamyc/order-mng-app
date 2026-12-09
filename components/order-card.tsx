import { StyleSheet, Text, View } from "react-native";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Card, Pill } from "./ui";
import type { Order } from "../services/orders";
import palette from "../utils/colors";

export function formatOrderAmount(value: number, currency?: string) {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "MYR",
    }).format(amount);
  } catch {
    // Keep the readable currency and amount fallback for unsupported currency codes.
    return `${currency || ""} ${amount.toFixed(2)}`.trim();
  }
}

export function OrderCard({ order }: { order: Order }) {
  const status = order.status
    ? `${order.status.charAt(0).toLocaleUpperCase()}${order.status.slice(1)}`
    : "Unknown";
  const tone =
    status.toLocaleLowerCase() === "delivered"
      ? "green"
      : status.toLocaleLowerCase() === "shipped"
        ? "blue"
        : ["processing", "pending"].includes(status.toLocaleLowerCase())
          ? "orange"
          : "neutral";
  const amount = formatOrderAmount(order.total_amount, order.currency);
  const initials =
    (order.client_name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  const createdAt = new Date(order.created_at);
  const date =
    order.created_at && !Number.isNaN(createdAt.getTime())
      ? new Intl.DateTimeFormat(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(createdAt)
      : "Date unavailable";
  return (
    <Card style={styles.orderCard}>
      <View style={styles.orderBottom}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileInitials}>{initials}</Text>
        </View>
        <View style={styles.customerDetails}>
          <Text style={styles.customerName} numberOfLines={1}>
            {order.client_name || "Customer"}
          </Text>
          <View style={styles.dateRow}>
            <Lucide name="calendar-days" size={12} color={palette.iconMuted} />
            <Text style={styles.orderDate}>{date}</Text>
          </View>
        </View>
        <View style={styles.amountStatus}>
          <Pill label={status} tone={tone} />
          <Text style={styles.amount} numberOfLines={1}>
            {amount}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  orderCard: { paddingHorizontal: 15, paddingVertical: 15 },
  orderBottom: { flexDirection: "row", alignItems: "center", gap: 10 },
  customerDetails: { flex: 1, gap: 7 },
  customerName: {
    flexShrink: 1,
    color: palette.secondaryText,
    fontSize: 12,
    fontWeight: "600",
  },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  orderDate: { color: palette.muted, fontSize: 10 },
  amountStatus: { alignItems: "flex-end", gap: 7, maxWidth: "42%" },
  amount: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: palette.greenTint,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInitials: { color: palette.green, fontSize: 17, fontWeight: "700" },
});
