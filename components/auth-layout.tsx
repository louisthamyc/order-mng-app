import { useState } from "react";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import palette from "../utils/colors";

export function AuthLayout({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
  title?: string;
  description?: string;
}) {
  return (
    <SafeAreaView style={authStyles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={authStyles.keyboardAvoidingView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={authStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={authStyles.container}>
            {children}
            {footer ? <View style={authStyles.footer}>{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  prefix,
  secureTextEntry = false,
  ...inputProps
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  error?: string;
  prefix?: string;
  secureTextEntry?: boolean;
} & Omit<
  import("react-native").TextInputProps,
  "value" | "onChangeText" | "placeholder" | "secureTextEntry"
>) {
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <View style={authStyles.field}>
      <Text style={authStyles.label}>{label}</Text>
      <View style={[authStyles.inputShell, error && authStyles.inputError]}>
        {prefix ? <Text style={authStyles.inputPrefix}>{prefix}</Text> : null}
        <TextInput
          accessibilityLabel={label}
          autoCorrect={false}
          placeholder={placeholder}
          placeholderTextColor={palette.placeholder}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !passwordVisible}
          style={authStyles.input}
          {...inputProps}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible ? "Hide password" : "Show password"
            }
            onPress={() => setPasswordVisible((visible) => !visible)}
            hitSlop={8}
          >
            <Text style={authStyles.passwordToggle}>
              {passwordVisible ? "Hide" : "Show"}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={authStyles.errorText}>{error}</Text> : null}
    </View>
  );
}

export const authStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.canvas },
  keyboardAvoidingView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  container: { width: "100%", maxWidth: 440, alignSelf: "center" },
  field: { gap: 8 },
  label: { color: palette.authLabel, fontSize: 12, fontWeight: "700" },
  inputShell: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: palette.borderInput,
    borderRadius: 13,
    backgroundColor: palette.white,
    paddingHorizontal: 14,
  },
  inputError: { borderColor: palette.red },
  inputPrefix: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "600",
    marginRight: 12,
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: palette.borderInput,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    color: palette.ink,
    fontSize: 14,
  },
  passwordToggle: {
    color: palette.green,
    fontSize: 12,
    fontWeight: "700",
    paddingLeft: 10,
  },
  errorText: { color: palette.red, fontSize: 11, lineHeight: 15 },
  footer: { marginTop: 22, alignItems: "center" },
});
