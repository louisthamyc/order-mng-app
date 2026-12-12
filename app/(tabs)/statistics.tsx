import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Card,
  Header,
  Screen,
  SectionHeading,
} from "../../components/ui";
import { Lucide } from "@react-native-vector-icons/lucide";
import { DailyRevenueBars } from "../../components/daily-revenue-bars";
import { formatOrderAmount } from "../../components/order-card";
import { useOrders } from "../../services/orders";
import { currentDayKey, dayStartFromKey } from "../../utils/order-rules";
import { summarizeLast7Days } from "../../utils/order-stats";
import palette from "../../utils/colors";

const PERIOD = "Last 7 days";

export default function StatisticsScreen() {
  const { data, error, isError, isPending, refetch } = useOrders();
  const orders = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  // Recomputed on the first render after local midnight.
  const todayKey = currentDayKey();
  const stats = useMemo(
    () => summarizeLast7Days(orders, dayStartFromKey(todayKey)),
    [orders, todayKey],
  );
  const hasData = !isPending && !isError;
  const isEmpty = hasData && stats.ordersPlaced === 0;
  const placeholder = isPending ? "…" : "–";

  return (
    <Screen>
      <Header
        eyebrow="STORE PERFORMANCE"
        title="Order stats"
        right={<Text style={screenStyles.periodLabel}>{PERIOD}</Text>}
      />
      <Card style={screenStyles.revenueCard}>
        <View style={screenStyles.revenueTop}>
          <Text style={screenStyles.revenueLabel}>Total revenue</Text>
          {isEmpty ? (
            <Text style={screenStyles.noDataBadge}>No data</Text>
          ) : null}
        </View>
        <Text style={screenStyles.revenueAmount}>
          {hasData
            ? formatOrderAmount(stats.revenueSen / 100, "MYR")
            : placeholder}
        </Text>
        {isEmpty ? (
          <Text style={screenStyles.revenueCompare}>
            No order data available yet.
          </Text>
        ) : null}
        {isPending ? (
          <View style={screenStyles.chartEmpty}>
            <ActivityIndicator color={palette.green} />
          </View>
        ) : isError ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading orders"
            onPress={() => void refetch()}
            style={screenStyles.chartEmpty}
          >
            <Text style={screenStyles.errorText}>
              {error instanceof Error ? error.message : "Couldn’t load orders."}
            </Text>
            <Text style={screenStyles.retryText}>Tap to try again</Text>
          </Pressable>
        ) : isEmpty ? (
          <View style={screenStyles.chartEmpty}>
            <Lucide
              name="chart-no-axes-column-increasing"
              size={23}
              color={palette.iconDisabled}
            />
            <Text style={screenStyles.chartEmptyText}>
              Order trends will appear here.
            </Text>
          </View>
        ) : (
          <DailyRevenueBars days={stats.days} />
        )}
      </Card>
      <StatCard
        label="Orders placed"
        value={hasData ? String(stats.ordersPlaced) : placeholder}
        caption={PERIOD}
      />
      <View>
        <SectionHeading title="Order breakdown" />
        <Card style={screenStyles.breakdownCard}>
          {isPending ? (
            <ActivityIndicator color={palette.green} />
          ) : isError ? (
            <View style={screenStyles.breakdownEmpty}>
              <Text style={screenStyles.breakdownEmptyText}>–</Text>
            </View>
          ) : isEmpty ? (
            <View style={screenStyles.breakdownEmpty}>
              <Lucide
                name="package-search"
                size={24}
                color={palette.iconDisabled}
              />
              <Text style={screenStyles.breakdownEmptyText}>
                No order data available yet.
              </Text>
            </View>
          ) : (
            stats.breakdown.map((row, index) => (
              <View
                key={row.label}
                style={[
                  screenStyles.breakdownRow,
                  index < stats.breakdown.length - 1 &&
                    screenStyles.breakdownBorder,
                ]}
              >
                <Text style={screenStyles.breakdownLabel}>{row.label}</Text>
                <Text style={screenStyles.breakdownCount}>{row.count}</Text>
              </View>
            ))
          )}
        </Card>
      </View>
    </Screen>
  );
}

function StatCard({
  label,
  value,
  caption,
}: {
  label: string;
  value: string;
  caption: string;
}) {
  return (
    <Card style={screenStyles.statCard}>
      <Text style={screenStyles.statLabel}>{label}</Text>
      <Text style={screenStyles.statValue}>{value}</Text>
      <View style={screenStyles.statCaptionRow}>
        <Text style={screenStyles.statCaption}>{caption}</Text>
      </View>
    </Card>
  );
}

const screenStyles = StyleSheet.create({
  periodLabel: { color: palette.periodText, fontSize: 11, fontWeight: "600" },
  noDataBadge: { color: palette.muted, fontSize: 10, fontWeight: "600" },
  revenueCard: { padding: 18 },
  revenueTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  revenueLabel: { color: palette.muted, fontSize: 12, fontWeight: "600" },
  revenueAmount: {
    marginTop: 11,
    fontSize: 28,
    lineHeight: 34,
    color: palette.ink,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  revenueCompare: { color: palette.muted, fontSize: 11, marginTop: 4 },
  chartEmpty: {
    minHeight: 86,
    marginTop: 15,
    borderRadius: 12,
    backgroundColor: palette.subtleSurface,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  chartEmptyText: { color: palette.muted, fontSize: 11 },
  errorText: { color: palette.muted, fontSize: 12, textAlign: "center" },
  retryText: {
    color: palette.green,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  statCard: { gap: 8, padding: 14 },
  statLabel: { color: palette.muted, fontSize: 11 },
  statValue: { color: palette.ink, fontSize: 20, fontWeight: "700" },
  statCaption: { color: palette.green, fontSize: 10, fontWeight: "600" },
  statCaptionRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  breakdownCard: { paddingVertical: 22 },
  breakdownEmpty: { alignItems: "center", gap: 9 },
  breakdownEmptyText: { color: palette.muted, fontSize: 11 },
  breakdownRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  breakdownBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  breakdownLabel: { color: palette.breakdownText, fontSize: 13 },
  breakdownCount: { color: palette.ink, fontSize: 14, fontWeight: "700" },
});
