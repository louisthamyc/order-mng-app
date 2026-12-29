import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Card, Header, Pill, Screen } from "../../components/ui";
import palette from "../../utils/colors";
import { useAuth } from "../../utils/auth-context";
import { isAdminRole } from "../../utils/role";
import { useProfile } from "../../services/auth";
import { getApiErrorMessage } from "../../services/api/error-message";

const menuItems = [
  { icon: "store", label: "Store details", hint: "Name, address and contact" },
  {
    icon: "bell",
    label: "Notifications",
    hint: "Manage order updates",
  },
  {
    icon: "credit-card",
    label: "Payments & payouts",
    hint: "Bank account and history",
  },
  { icon: "life-buoy", label: "Help & support", hint: "We’re here to help" },
] as const;

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut, userId, role } = useAuth();
  const { data: profile, error, isError, isLoading } = useProfile(userId);

  const name =
    profile?.name ?? (isLoading ? "Loading profile…" : "Profile unavailable");
  const initials =
    profile?.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";

  return (
    <Screen>
      <Header
        eyebrow="ACCOUNT"
        title="Profile"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More profile options"
            style={screenStyles.moreButton}
          >
            <Lucide name="ellipsis" size={20} color={palette.ink} />
          </Pressable>
        }
      />
      <Card style={screenStyles.profileCard}>
        <View style={screenStyles.profileAvatar}>
          <Text style={screenStyles.profileInitials}>{initials}</Text>
          <View style={screenStyles.onlineDot} />
        </View>
        <Text style={screenStyles.profileName}>{name}</Text>
        {isError ? (
          <Text style={screenStyles.profileEmail}>
            {getApiErrorMessage(error, "Could not load profile.")}
          </Text>
        ) : (
          <Text style={screenStyles.profileEmail}>
            {profile?.phone_number || "Phone number unavailable"}
          </Text>
        )}
        <View style={screenStyles.profileStore}>
          <Lucide name="store" size={15} color={palette.green} />
          <Text style={screenStyles.storeName}>Account role</Text>
          <Pill label={profile?.role?.toUpperCase() ?? "—"} tone="green" />
        </View>
      </Card>
      {isAdminRole(role) ? (
        <View>
          <Text style={screenStyles.menuSectionTitle}>STORE SETTINGS</Text>
          <Card style={screenStyles.menuCard}>
            {menuItems.map((item, index) => (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                style={[
                  screenStyles.menuRow,
                  index < menuItems.length - 1 && screenStyles.menuBorder,
                ]}
              >
                <View style={screenStyles.menuIcon}>
                  <Lucide name={item.icon} size={17} color={palette.green} />
                </View>
                <View style={screenStyles.menuCopy}>
                  <Text style={screenStyles.menuLabel}>{item.label}</Text>
                  <Text style={screenStyles.menuHint}>{item.hint}</Text>
                </View>
                <Lucide
                  name="chevron-right"
                  size={18}
                  color={palette.placeholder}
                />
              </Pressable>
            ))}
          </Card>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          await signOut();
          router.replace("/");
        }}
        style={screenStyles.signOutButton}
      >
        <Text style={screenStyles.signOutText}>Sign out</Text>
      </Pressable>
    </Screen>
  );
}

const screenStyles = StyleSheet.create({
  moreButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.borderSoft,
  },
  profileCard: { alignItems: "center", paddingVertical: 22 },
  profileAvatar: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: palette.greenTint,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  profileInitials: { color: palette.green, fontSize: 21, fontWeight: "700" },
  onlineDot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: palette.success,
    borderColor: palette.white,
    borderWidth: 2,
    position: "absolute",
    right: 0,
    bottom: 0,
  },
  profileName: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 12,
  },
  profileEmail: { color: palette.muted, fontSize: 12, marginTop: 4 },
  profileStore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 15,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: palette.subtleSurface,
    borderRadius: 10,
  },
  storeName: {
    color: palette.secondaryTextStrong,
    fontSize: 11,
    fontWeight: "600",
  },
  menuSectionTitle: {
    color: palette.muted,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: "700",
    marginBottom: 10,
    marginLeft: 2,
  },
  menuCard: { paddingVertical: 0 },
  menuRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  menuIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: palette.iconSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  menuCopy: { flex: 1, gap: 3 },
  menuLabel: { color: palette.ink, fontSize: 12, fontWeight: "700" },
  menuHint: { color: palette.muted, fontSize: 10 },
  signOutButton: {
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    borderRadius: 13,
    backgroundColor: palette.white,
    marginTop: -9,
  },
  signOutText: { color: palette.green, fontSize: 12, fontWeight: "700" },
});
