import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Card, Header, Pill, Screen } from "../../components/ui";
import { useOrders } from "../../services/orders";
import type { Order } from "../../services/orders";
import palette from "../../utils/colors";

const filters = [
  "All",
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
] as const;
type OrderFilter = (typeof filters)[number];

export default function OrdersScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<OrderFilter>("All");
  const [query, setQuery] = useState("");
  const { data, error, isError, isPending, isFetching, refetch } = useOrders();
  const orders = Array.isArray(data) ? data : [];

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleOrders = orders.filter((order) => {
    const matchesFilter =
      filter === "All" ||
      order.status.toLocaleLowerCase() === filter.toLocaleLowerCase();
    const searchable = [
      order.order_number,
      order.client_name,
      order.client_phone,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    return (
      matchesFilter &&
      (!normalizedQuery || searchable.includes(normalizedQuery))
    );
  });

  return (
    <View style={screenStyles.screen}>
      <Screen style={screenStyles.screenContent}>
        <Header
          eyebrow="YOUR STORE"
          title="Orders"
          right={
            <View style={screenStyles.headerActions}>
              <View style={screenStyles.orderCount}>
                <Text style={screenStyles.orderCountText}>
                  {orders.length} {orders.length === 1 ? "order" : "orders"}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Refresh orders"
                onPress={() => void refetch()}
                disabled={isFetching}
                style={screenStyles.refreshButton}
              >
                <Lucide name="refresh-cw" size={17} color={palette.green} />
              </Pressable>
            </View>
          }
        />
        <View style={screenStyles.searchBox}>
          <Lucide name="search" size={18} color={palette.iconMuted} />
          <TextInput
            accessibilityLabel="Search orders"
            placeholder="Search orders or customers"
            placeholderTextColor={palette.placeholderMuted}
            value={query}
            onChangeText={setQuery}
            style={screenStyles.searchInput}
            returnKeyType="search"
          />
        </View>
        <View style={screenStyles.filters}>
          {filters.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === item }}
              style={[
                screenStyles.filterChip,
                filter === item && screenStyles.filterActive,
              ]}
            >
              <Text
                style={[
                  screenStyles.filterText,
                  filter === item && screenStyles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={screenStyles.listHeading}>
          <Text style={screenStyles.listHeadingText}>
            {filter === "All" ? "Recent orders" : `${filter} orders`}
          </Text>
          <Text style={screenStyles.listHeadingMeta}>
            {visibleOrders.length} shown
          </Text>
        </View>

        {isPending || isFetching ? (
          <Card style={screenStyles.feedbackCard}>
            <ActivityIndicator color={palette.green} />
            <Text style={screenStyles.feedbackText}>Loading orders…</Text>
          </Card>
        ) : isError ? (
          <Card style={screenStyles.feedbackCard}>
            <Lucide name="triangle-alert" size={25} color={palette.orange} />
            <Text style={screenStyles.emptyTitle}>Couldn’t load orders</Text>
            <Text style={screenStyles.emptyCopy}>
              {error instanceof Error
                ? error.message
                : "Check your connection and try again."}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void refetch()}
              style={screenStyles.retryButton}
            >
              <Text style={screenStyles.retryText}>Try again</Text>
            </Pressable>
          </Card>
        ) : visibleOrders.length === 0 ? (
          <Card style={screenStyles.feedbackCard}>
            <Lucide
              name="package-search"
              size={28}
              color={palette.iconDisabled}
            />
            <Text style={screenStyles.emptyTitle}>
              {orders.length === 0
                ? "No orders available"
                : "No matching orders"}
            </Text>
            <Text style={screenStyles.emptyCopy}>
              {orders.length === 0
                ? "Orders will appear here when they’re available."
                : "Try another status or search term."}
            </Text>
          </Card>
        ) : (
          <View style={screenStyles.orderList}>
            {visibleOrders.map((order) => (
              <OrderCard key={order.order_id} order={order} />
            ))}
          </View>
        )}
      </Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create order"
        onPress={() => router.push("/create-order")}
        style={screenStyles.fab}
      >
        <Lucide name="plus" size={20} color={palette.white} />
        <Text style={screenStyles.fabText}>Create order</Text>
      </Pressable>
    </View>
  );
}

function OrderCard({ order }: { order: Order }) {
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
  let amount =
    `${order.currency || ""} ${Number(order.total_amount || 0).toFixed(2)}`.trim();
  const initials =
    order?.client_name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  try {
    amount = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: order.currency || "MYR",
    }).format(Number(order.total_amount || 0));
  } catch {
    // Keep the readable currency and amount fallback for unsupported currency codes.
  }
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
    <Card style={screenStyles.orderCard}>
      <View style={screenStyles.orderTop}>
        <Text style={screenStyles.orderNumber} numberOfLines={1}>
          {order.order_number || "Order"}
        </Text>
        <Pill label={status} tone={tone} />
      </View>
      <View style={screenStyles.orderBottom}>
        <View style={screenStyles.profileAvatar}>
          <Text style={screenStyles.profileInitials}>{initials}</Text>
        </View>
        <View style={screenStyles.customerDetails}>
          <Text style={screenStyles.customerName} numberOfLines={1}>
            {order.client_name || "Customer"}
          </Text>
          <View style={screenStyles.dateRow}>
            <Lucide name="calendar-days" size={12} color={palette.iconMuted} />
            <Text style={screenStyles.orderDate}>{date}</Text>
          </View>
        </View>
        <Text style={screenStyles.amount} numberOfLines={1}>
          {amount}
        </Text>
      </View>
    </Card>
  );
}

const screenStyles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: { paddingBottom: 100 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    height: 56,
    borderRadius: 28,
    paddingHorizontal: 20,
    backgroundColor: palette.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: palette.white, fontSize: 13, fontWeight: "700" },
  orderCount: {
    backgroundColor: palette.greenLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  orderCountText: { fontSize: 11, color: palette.green, fontWeight: "700" },
  searchBox: {
    height: 48,
    backgroundColor: palette.white,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    color: palette.ink,
    fontSize: 13,
    paddingVertical: 0,
  },
  filters: { flexDirection: "row", gap: 8 },
  filterChip: {
    borderRadius: 99,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    backgroundColor: palette.white,
  },
  filterActive: { backgroundColor: palette.green, borderColor: palette.green },
  filterText: { color: palette.filterText, fontSize: 11, fontWeight: "600" },
  filterTextActive: { color: palette.white },
  listHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: -11,
  },
  listHeadingText: { color: palette.ink, fontSize: 16, fontWeight: "700" },
  listHeadingMeta: { color: palette.muted, fontSize: 11 },
  feedbackCard: {
    alignItems: "center",
    paddingVertical: 35,
    paddingHorizontal: 18,
    gap: 10,
  },
  feedbackText: { color: palette.muted, fontSize: 13 },
  emptyTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyCopy: { color: palette.muted, fontSize: 12, textAlign: "center" },
  retryButton: {
    marginTop: 4,
    backgroundColor: palette.green,
    borderRadius: 11,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: { color: palette.white, fontSize: 12, fontWeight: "700" },
  orderList: { gap: 11 },
  orderCard: { paddingHorizontal: 15, paddingVertical: 13, gap: 12 },
  orderTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  orderNumber: {
    flex: 1,
    color: palette.ink,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.1,
  },
  orderBottom: { flexDirection: "row", alignItems: "center", gap: 10 },
  customerDetails: { flex: 1, gap: 4 },
  customerName: {
    flexShrink: 1,
    color: palette.secondaryText,
    fontSize: 12,
    fontWeight: "600",
  },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  orderDate: { color: palette.muted, fontSize: 10 },
  amount: {
    maxWidth: "42%",
    color: palette.ink,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  profileAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: palette.greenTint,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInitials: { color: palette.green, fontSize: 14, fontWeight: "700" },
});
