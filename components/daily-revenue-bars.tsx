import { StyleSheet, Text, View } from "react-native";
import { formatOrderAmount } from "./order-card";
import type { DayRevenue } from "../utils/order-stats";
import palette from "../utils/colors";

export const TRACK_HEIGHT = 56;
export const MIN_BAR = 3;

const shortWeekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Bar height: the busiest day fills the track; any revenue stays visible. */
function barHeight(revenueSen: number, max: number) {
  if (max === 0 || revenueSen === 0) return 0;
  return Math.max(MIN_BAR, Math.round((revenueSen / max) * TRACK_HEIGHT));
}

/** One revenue bar per day, oldest on the left, today highlighted. */
export function DailyRevenueBars({ days }: { days: DayRevenue[] }) {
  const max = Math.max(0, ...days.map((day) => day.revenueSen));
  return (
    <View style={styles.chart}>
      {days.map((day) => (
        <View
          key={day.key}
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${day.isToday ? "Today, " : ""}${longDate.format(day.date)}, ${formatOrderAmount(day.revenueSen / 100, "MYR")}`}
          testID={`revenue-bar-${day.key}`}
          style={styles.column}
        >
          <View style={styles.track}>
            <View
              testID={`revenue-bar-fill-${day.key}`}
              style={[
                styles.bar,
                {
                  height: barHeight(day.revenueSen, max),
                  backgroundColor: day.isToday ? palette.green : palette.chartBar,
                },
              ]}
            />
          </View>
          <Text style={styles.label}>{shortWeekday.format(day.date)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: "row", gap: 6, marginTop: 15 },
  column: { flex: 1, alignItems: "stretch" },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: 6,
    backgroundColor: palette.chartTrack,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  bar: { width: "100%", borderRadius: 6 },
  label: {
    color: palette.chartTextMuted,
    fontSize: 10,
    marginTop: 4,
    textAlign: "center",
  },
});
