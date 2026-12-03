import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Card, Header, Screen } from "../../components/ui";
import palette from "../../utils/colors";

const filters = ["All", "Processing", "Shipped", "Delivered"];

export default function OrdersScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const visibleOrders: never[] = [];

  return (
    <View style={screenStyles.screen}>
    <Screen style={screenStyles.screenContent}>
      <Header
        eyebrow="YOUR STORE"
        title="Orders"
        right={
          <View style={screenStyles.orderCount}>
            <Text style={screenStyles.orderCountText}>0 total</Text>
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
      <Card style={{ paddingVertical: 0 }}>
        <View style={screenStyles.emptyState}>
          <Lucide name="package-search" size={28} color={palette.iconDisabled} />
          <Text style={screenStyles.emptyTitle}>No orders available</Text>
          <Text style={screenStyles.emptyCopy}>
            Orders will appear here when they’re available.
          </Text>
        </View>
      </Card>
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

const screenStyles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: { paddingBottom: 100 },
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
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    marginTop: 10,
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  emptyCopy: {
    marginTop: 5,
    color: palette.muted,
    fontSize: 12,
    textAlign: "center",
  },
});
