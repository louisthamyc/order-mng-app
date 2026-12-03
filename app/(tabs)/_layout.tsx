import { Tabs } from "expo-router";
import { Image } from "react-native";
import type { ColorValue, ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import palette from "../../utils/colors";

function TabIcon({ source, color }: { source: ImageSourcePropType; color: ColorValue }) {
  return (
    <Image
      source={source}
      style={{ width: 24, height: 24, tintColor: color }}
      resizeMode="contain"
    />
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.green,
        tabBarInactiveTintColor: palette.tabInactive,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 7),
          borderTopColor: palette.borderTab,
          backgroundColor: palette.white,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={require("../../assets/navigation/dashboard.png")}
              color={color}
            />
          ),
          tabBarAccessibilityLabel: "Dashboard",
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={require("../../assets/navigation/orders.png")}
              color={color}
            />
          ),
          tabBarAccessibilityLabel: "Orders",
        }}
      />
      <Tabs.Screen
        name="statistics"
        options={{
          title: "Order stats",
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={require("../../assets/navigation/statistics.png")}
              color={color}
            />
          ),
          tabBarAccessibilityLabel: "Order statistics",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <TabIcon
              source={require("../../assets/navigation/profile.png")}
              color={color}
            />
          ),
          tabBarAccessibilityLabel: "Profile",
        }}
      />
    </Tabs>
  );
}
