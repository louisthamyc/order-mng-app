import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Card,
  Header,
  Screen,
  SectionHeading,
} from "../../components/ui";
import { Lucide } from "@react-native-vector-icons/lucide";
import palette from "../../utils/colors";

type StatTone = "green" | "blue" | "orange" | "red";

export default function StatisticsScreen() {
  return (
    <Screen>
      <Header
        eyebrow="STORE PERFORMANCE"
        title="Order stats"
        right={
          <Pressable
            accessibilityRole="button"
            style={screenStyles.periodButton}
          >
            <Text style={screenStyles.periodButtonText}>This week</Text>
            <Lucide name="chevron-down" size={14} color={palette.periodText} />
          </Pressable>
        }
      />
      <Card style={screenStyles.revenueCard}>
        <View style={screenStyles.revenueTop}>
          <Text style={screenStyles.revenueLabel}>Total revenue</Text>
          <Text style={screenStyles.noDataBadge}>No data</Text>
        </View>
        <Text style={screenStyles.revenueAmount}>
          RM 0<Text style={screenStyles.revenueDecimal}>.00</Text>
        </Text>
        <Text style={screenStyles.revenueCompare}>
          No order data available yet.
        </Text>
        <View style={screenStyles.chartEmpty}>
          <Lucide name="chart-no-axes-column-increasing" size={23} color={palette.iconDisabled} />
          <Text style={screenStyles.chartEmptyText}>Order trends will appear here.</Text>
        </View>
      </Card>
      <View style={screenStyles.statGrid}>
        <StatCard
          label="Orders placed"
          value="0"
          caption="No order data available"
          tone="green"
        />
        <StatCard
          label="Average order"
          value="RM 0.00"
          caption="No order data available"
          tone="blue"
        />
        <StatCard
          label="Fulfilled"
          value="0"
          caption="No order data available"
          tone="orange"
        />
        <StatCard
          label="Cancelled"
          value="0"
          caption="No order data available"
          tone="red"
        />
      </View>
      <View>
        <SectionHeading title="Order breakdown" />
        <Card style={screenStyles.breakdownCard}>
          <View style={screenStyles.breakdownEmpty}>
            <Lucide name="package-search" size={24} color={palette.iconDisabled} />
            <Text style={screenStyles.breakdownEmptyText}>No order data available yet.</Text>
          </View>
        </Card>
      </View>
    </Screen>
  );
}

function StatCard({ label, value, caption, tone }: { label: string; value: string; caption: string; tone: StatTone }) {
  const color = {
    green: palette.green,
    blue: palette.blue,
    orange: palette.orange,
    red: palette.red,
  }[tone];
  return (
    <Card style={screenStyles.statCard}>
      <Text style={screenStyles.statLabel}>{label}</Text>
      <Text style={screenStyles.statValue}>{value}</Text>
      <View style={screenStyles.statCaptionRow}>
        <Text style={[screenStyles.statCaption, { color }]}>{caption}</Text>
      </View>
    </Card>
  );
}

const screenStyles = StyleSheet.create({
  periodButton: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    backgroundColor: palette.white,
    borderColor: palette.borderControl,
    borderWidth: 1,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  periodButtonText: { color: palette.periodText, fontSize: 11, fontWeight: "600" },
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
  revenueDecimal: { fontSize: 20, color: palette.revenueTextMuted, fontWeight: "600" },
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
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: { width: "48%", flexGrow: 1, gap: 8, padding: 14 },
  statLabel: { color: palette.muted, fontSize: 11 },
  statValue: { color: palette.ink, fontSize: 20, fontWeight: "700" },
  statCaption: { fontSize: 10, fontWeight: "600" },
  statCaptionRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  breakdownCard: { paddingVertical: 22 },
  breakdownEmpty: { alignItems: "center", gap: 9 },
  breakdownEmptyText: { color: palette.muted, fontSize: 11 },
});
