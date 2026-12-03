import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { ReactNode } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import palette from "../utils/colors";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
};

export function Screen({ children, scroll = true, style }: ScreenProps) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, style]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, style]}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {content}
    </SafeAreaView>
  );
}

export function Header({
  eyebrow,
  title,
  right,
}: {
  eyebrow: string;
  title: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

export function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction}>
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Pill({
  label,
  tone = "green",
}: {
  label: string;
  tone?: "orange" | "blue" | "green" | "red" | "neutral";
}) {
  const tones = {
    green: [palette.greenLight, palette.green],
    orange: [palette.orangeLight, palette.orange],
    blue: [palette.blueLight, palette.blue],
    neutral: [palette.neutralSurface, palette.neutralText],
    red: [palette.redLight, palette.red],
  };
  const [backgroundColor, color] = tones[tone] || tones.green;
  return (
    <View style={[styles.pill, { backgroundColor }]}>
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.canvas },
  content: {
    paddingHorizontal: 20,
    paddingTop: 13,
    paddingBottom: 28,
    gap: 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  title: {
    color: palette.ink,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: palette.ink },
  action: { fontSize: 13, fontWeight: "700", color: palette.green },
  card: {
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: palette.borderCard,
  },
  pill: {
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  pillText: { fontSize: 10, lineHeight: 13, fontWeight: "700" },
});
