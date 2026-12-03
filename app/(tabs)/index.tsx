import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import {
  Card,
  Header,
  Pill,
  Screen,
  SectionHeading,
} from "../../components/ui";
import palette from "../../utils/colors";
type OrderTone = "orange" | "blue" | "green";

const metrics = [
  {
    label: "Total orders",
    value: "0",
  },
  {
    label: "Revenue today",
    value: "RM 0.00",
  },
];

export default function DashboardScreen() {
  const router = useRouter();
  const today: Date = new Date();
  const formattedDate: string = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(today)
    .toUpperCase();

  return (
    <Screen>
      <Header
        eyebrow={formattedDate}
        title="Dashboard"
        right={
          <View style={screenStyles.avatar}>
            <Lucide name="user-round" size={20} color={palette.green} />
          </View>
        }
      />
      <View style={screenStyles.metricsGrid}>
        {metrics.map((metric) => (
          <Card key={metric.label} style={screenStyles.metricCard}>
            <Text style={screenStyles.metricLabel}>{metric.label}</Text>
            <Text style={screenStyles.metricValue}>{metric.value}</Text>
            <View style={screenStyles.metricFooter}>
              <Text style={screenStyles.metricHint}>No order data available</Text>
            </View>
          </Card>
        ))}
      </View>
      <Card style={screenStyles.fulfillmentCard}>
        <View style={screenStyles.fulfillmentTop}>
          <View>
            <Text style={screenStyles.fulfillmentLabel}>Needs attention</Text>
            <Text style={screenStyles.fulfillmentValue}>0 orders</Text>
          </View>
        </View>
        <Text style={screenStyles.fulfillmentCopy}>
          No orders currently need attention.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/orders")}
          style={screenStyles.fulfillmentButton}
        >
          <Text style={screenStyles.fulfillmentButtonText}>Review orders</Text>
        </Pressable>
      </Card>
      <View>
        <SectionHeading
          title="Recent orders"
          action="View all"
          onAction={() => router.push("/orders")}
        />
        <Card style={screenStyles.emptyOrdersCard}>
          <Text style={screenStyles.emptyOrdersText}>No orders available yet.</Text>
        </Card>
      </View>
      <View>
        <SectionHeading title="Today at a glance" />
        <Card style={screenStyles.glanceCard}>
          <Glance label="Awaiting payment" value="0" tone="orange" />
          <Glance label="Ready to ship" value="0" tone="blue" />
          <Glance label="Completed" value="0" tone="green" last />
        </Card>
      </View>
    </Screen>
  );
}

function Glance({
  label,
  value,
  tone,
  last = false,
}: {
  label: string;
  value: string;
  tone: OrderTone;
  last?: boolean;
}) {
  return (
    <View style={[screenStyles.glanceRow, !last && screenStyles.glanceBorder]}>
      <View style={screenStyles.glanceLabel}>
        <Pill label=" " tone={tone} />
        <Text style={screenStyles.glanceText}>{label}</Text>
      </View>
      <Text style={screenStyles.glanceValue}>{value}</Text>
    </View>
  );
}

const screenStyles = StyleSheet.create({
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: palette.greenTint,
    alignItems: "center",
    justifyContent: "center",
  },
  metricsGrid: { flexDirection: "row", gap: 12 },
  metricCard: { flex: 1, padding: 15, gap: 9 },
  metricLabel: { color: palette.muted, fontSize: 12, fontWeight: "500" },
  metricValue: {
    color: palette.ink,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: "700",
  },
  metricFooter: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  metricHint: { fontSize: 10, color: palette.muted },
  fulfillmentCard: {
    backgroundColor: palette.green,
    borderColor: palette.green,
    padding: 19,
  },
  fulfillmentTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fulfillmentLabel: {
    color: palette.greenOnDark,
    fontSize: 12,
    fontWeight: "600",
  },
  fulfillmentValue: {
    color: palette.white,
    fontSize: 26,
    fontWeight: "700",
    marginTop: 3,
  },
  fulfillmentCopy: {
    color: palette.greenTextOnDark,
    fontSize: 12,
    marginTop: 6,
  },
  fulfillmentButton: {
    alignSelf: "flex-start",
    marginTop: 17,
    backgroundColor: palette.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 11,
  },
  fulfillmentButtonText: {
    color: palette.green,
    fontSize: 12,
    fontWeight: "700",
  },
  emptyOrdersCard: { paddingVertical: 21 },
  emptyOrdersText: { color: palette.muted, fontSize: 12, textAlign: "center" },
  glanceCard: { paddingVertical: 0 },
  glanceRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  glanceBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  glanceLabel: { flexDirection: "row", alignItems: "center", gap: 9 },
  glanceText: { color: palette.secondaryText, fontSize: 13 },
  glanceValue: { color: palette.ink, fontWeight: "700", fontSize: 14 },
});
