import { ActivityIndicator, Pressable, Text, StyleSheet } from "react-native";
import palette from "../utils/colors";

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  loadingLabel = "Signing in...",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && !isDisabled && styles.primaryButtonPressed,
        isDisabled && !loading && styles.primaryButtonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={palette.white}
          size="large"
          style={styles.buttonSpinner}
        />
      ) : null}
      <Text style={styles.primaryButtonText}>
        {loading ? loadingLabel : label}
      </Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  primaryButton: {
    height: 52,
    borderRadius: 14,
    backgroundColor: palette.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginTop: 7,
  },
  primaryButtonPressed: { backgroundColor: palette.green },
  primaryButtonDisabled: { opacity: 0.5 },
  buttonSpinner: { marginRight: 8 },
  primaryButtonText: { color: palette.white, fontSize: 14, fontWeight: "700" },
});
