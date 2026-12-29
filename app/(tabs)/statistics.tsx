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
import { DailyRevenueList } from "../../components/daily-revenue-list";
import { formatOrderAmount } from "../../components/order-card";
import { useOrders } from "../../services/orders";
import { currentDayKey, dayStartFromKey } from "../../utils/order-rules";
import { summarizeThisMonth } from "../../utils/order-stats";
import palette from "../../utils/colors";

const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

const STATUS_COLORS: Record<string, string> = {
  Pending: palette.orangeAccent,
  Processing: palette.blueAccent,
  Delivered: palette.success,
  Cancelled: palette.redAccent,
};

function statusColor(label: string) {
  return STATUS_COLORS[label] ?? palette.iconMuted;
}

export default function StatisticsScreen() {
  const { data, error, isError, isPending, refetch } = useOrders();
  const orders = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const todayKey = currentDayKey();
  const stats = useMemo(
    () => summarizeThisMonth(orders, dayStartFromKey(todayKey)),
    [orders, todayKey],
  );
  const period = monthYear.format(dayStartFromKey(todayKey));
  const hasData = !isPending && !isError;
  const isEmpty = hasData && stats.ordersPlaced === 0;
  const placeholder = isPending ? "…" : "–";

  return (
    <Screen>
      <Header
        eyebrow="STORE PERFORMANCE"
        title="Order stats"
        right={<Text style={screenStyles.periodLabel}>{period}</Text>}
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
          <DailyRevenueList days={stats.days} />
        )}
      </Card>
      <StatCard
        label="Orders placed"
        value={hasData ? String(stats.ordersPlaced) : placeholder}
        caption={period}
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
            <>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={screenStyles.stackedBar}
              >
                {stats.breakdown.map((row) => (
                  <View
                    key={row.label}
                    style={{
                      flex: row.count,
                      backgroundColor: statusColor(row.label),
                    }}
                  />
                ))}
              </View>
              {stats.breakdown.map((row, index) => (
                <View
                  key={row.label}
                  style={[
                    screenStyles.breakdownRow,
                    index < stats.breakdown.length - 1 &&
                      screenStyles.breakdownBorder,
                  ]}
                >
                  <View
                    style={[
                      screenStyles.breakdownDot,
                      { backgroundColor: statusColor(row.label) },
                    ]}
                  />
                  <Text style={screenStyles.breakdownLabel}>{row.label}</Text>
                  <Text style={screenStyles.breakdownPercent}>
                    {Math.round((row.count / stats.ordersPlaced) * 100)}%
                  </Text>
                  <Text style={screenStyles.breakdownCount}>{row.count}</Text>
                </View>
              ))}
            </>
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
  breakdownCard: { paddingVertical: 18 },
  breakdownEmpty: { alignItems: "center", gap: 9 },
  breakdownEmptyText: { color: palette.muted, fontSize: 11 },
  stackedBar: {
    height: 10,
    flexDirection: "row",
    borderRadius: 5,
    overflow: "hidden",
    gap: 2,
    marginBottom: 8,
    backgroundColor: palette.chartTrack,
  },
  breakdownRow: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  breakdownBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  breakdownDot: { width: 10, height: 10, borderRadius: 5 },
  breakdownLabel: {
    flex: 1,
    color: palette.breakdownText,
    fontSize: 13,
    fontWeight: "500",
  },
  breakdownPercent: { color: palette.muted, fontSize: 12 },
  breakdownCount: {
    minWidth: 28,
    textAlign: "right",
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
});
