import { StyleSheet, Text, View } from "react-native";
import { formatOrderAmount } from "./order-card";
import type { DayRevenue } from "../utils/order-stats";
import palette from "../utils/colors";

const shortDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

const orderText = (count: number) =>
  `${count} ${count === 1 ? "order" : "orders"}`;

export function DailyRevenueList({ days }: { days: DayRevenue[] }) {
  const salesDays = days.filter((day) => day.revenueSen > 0).reverse();
  const max = Math.max(0, ...salesDays.map((day) => day.revenueSen));
  const best = salesDays.find((day) => day.revenueSen === max);

  return (
    <View style={styles.list}>
      <Text style={styles.heading}>Sales by date</Text>
      {salesDays.length === 0 ? (
        <Text style={styles.empty}>No sales yet this month.</Text>
      ) : null}
      {salesDays.map((day) => {
        const date = `${day.isToday ? "Today, " : ""}${shortDate.format(day.date)}`;
        const amount = formatOrderAmount(day.revenueSen / 100, "MYR");
        const detail = `${orderText(day.orderCount)}${day === best ? " · Best day" : ""}`;
        return (
          <View
            key={day.key}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${date}, ${amount}, ${detail}`}
            testID={`revenue-day-${day.key}`}
            style={styles.row}
          >
            <View style={styles.line}>
              <Text style={styles.date}>{date}</Text>
              <Text style={styles.amount}>{amount}</Text>
            </View>
            <View style={styles.track}>
              <View
                testID={`revenue-day-fill-${day.key}`}
                style={[
                  styles.bar,
                  {
                    width: `${(day.revenueSen / max) * 100}%`,
                    backgroundColor: day.isToday
                      ? palette.green
                      : palette.chartBar,
                  },
                ]}
              />
            </View>
            <Text style={styles.detail}>{detail}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 18, gap: 14 },
  heading: { color: palette.ink, fontSize: 13, fontWeight: "700" },
  empty: { color: palette.muted, fontSize: 11 },
  row: { gap: 5 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  date: { color: palette.breakdownText, fontSize: 13, fontWeight: "500" },
  amount: { color: palette.ink, fontSize: 13, fontWeight: "700" },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.chartTrack,
    overflow: "hidden",
  },
  bar: { height: "100%", minWidth: 4, borderRadius: 4 },
  detail: { color: palette.chartTextMuted, fontSize: 10 },
});
