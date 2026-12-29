import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { AuthField, AuthLayout } from "../../components/auth-layout";
import palette from "../../utils/colors";
import { PrimaryButton } from "../../components/button";
import { useSignin } from "../../services/auth";
import { getApiErrorMessage } from "../../services/api/error-message";
import { useAuth } from "../../utils/auth-context";

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [notice, setNotice] = useState("");
  const signin = useSignin();
  const { signIn } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const isLoading = signin.isPending || isSigningIn;

  async function handleSubmit() {
    if (isLoading) return;

    const nextErrors: { email?: string; password?: string } = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    setNotice("");
    if (Object.keys(nextErrors).length === 0) {
      signin.reset();
      let response: Awaited<ReturnType<typeof signin.mutateAsync>>;

      try {
        response = await signin.mutateAsync({ email: email.trim(), password });
      } catch {
        return;
      }

      setIsSigningIn(true);
      try {
        await signIn(
          response.accessToken,
          response.expiresAt,
          response.user.id,
        );
      } catch (error: unknown) {
        setNotice(getApiErrorMessage(error, "Unable to save sign-in."));
        return;
      } finally {
        setIsSigningIn(false);
      }

      router.replace("/(tabs)");
    }
  }

  return (
    <AuthLayout
      footer={
        <Text style={screenStyles.footerText}>
          No account yet?{" "}
          <Text
            style={screenStyles.link}
            onPress={() => router.replace("/sign-up")}
          >
            Create an account
          </Text>
        </Text>
      }
    >
      <View style={screenStyles.form}>
        <AuthField
          label="Email address"
          placeholder="you@company.com"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <AuthField
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          error={errors.password}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => void handleSubmit()}
        />

        <View style={screenStyles.optionsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setNotice("not available")}
          >
            <Text style={screenStyles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        {notice || signin.error ? (
          <Text style={screenStyles.notice}>
            {notice || getApiErrorMessage(signin.error, "Unable to sign in.")}
          </Text>
        ) : null}

        <PrimaryButton
          label="Sign in"
          onPress={() => void handleSubmit()}
          loading={isLoading}
        />
      </View>
    </AuthLayout>
  );
}

const screenStyles = StyleSheet.create({
  form: { gap: 18 },
  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: -2,
  },
  link: { color: palette.green, fontSize: 12, fontWeight: "700" },
  notice: { color: palette.muted, fontSize: 11, lineHeight: 16, marginTop: -7 },
  footerText: { color: palette.muted, fontSize: 12 },
});
