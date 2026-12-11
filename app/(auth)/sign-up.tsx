import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { AuthField, AuthLayout } from "../../components/auth-layout";
import palette from "../../utils/colors";
import { PrimaryButton } from "../../components/button";
import { useSignup } from "../../services/auth";
import { getApiErrorMessage } from "../../services/api/error-message";

export default function SignUpScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [role, setRole] = useState<"admin" | "worker">("worker");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const signup = useSignup();
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    phoneNumber?: string;
    password?: string;
    terms?: string;
  }>({});

  async function handleSubmit() {
    if (signup.isPending) return;
    const nextErrors: {
      name?: string;
      email?: string;
      phoneNumber?: string;
      password?: string;
      terms?: string;
    } = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!phoneNumber.trim()) {
      nextErrors.phoneNumber = "Enter your phone number.";
    }
    if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters for your password.";
    }
    if (!acceptedTerms)
      nextErrors.terms = "Please accept the terms to continue.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      try {
        await signup.mutateAsync({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          phone_number: `60${phoneNumber}`,
        });
        router.replace("/");
      } catch {
        // The mutation exposes the API error for rendering below.
      }
    }
  }

  return (
    <AuthLayout
      footer={
        <Text style={screenStyles.footerText}>
          Already have an account?{" "}
          <Text style={screenStyles.link} onPress={() => router.replace("/")}>
            Sign in
          </Text>
        </Text>
      }
    >
      <View style={screenStyles.form}>
        <AuthField
          label="Full name"
          placeholder="name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
          error={errors.name}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
        />
        <AuthField
          label="Email"
          placeholder="you@example.com"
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
          label="Phone number"
          prefix="+60"
          placeholder="Enter phone number"
          value={phoneNumber}
          onChangeText={(value) => {
            setPhoneNumber(sanitizeMalaysianPhone(value));
            setErrors((current) => ({ ...current, phoneNumber: undefined }));
          }}
          error={errors.phoneNumber}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="next"
        />
        <View>
          <Text style={screenStyles.roleLabel}>Role</Text>
          <View style={screenStyles.roleOptions}>
            {(["admin", "worker"] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: role === option }}
                onPress={() => setRole(option)}
                style={[
                  screenStyles.roleOption,
                  role === option && screenStyles.roleOptionSelected,
                ]}
              >
                <Text
                  style={[
                    screenStyles.roleOptionText,
                    role === option && screenStyles.roleOptionTextSelected,
                  ]}
                >
                  {option === "admin" ? "Admin" : "Worker"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <AuthField
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          error={errors.password}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void handleSubmit()}
        />

        <View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: acceptedTerms }}
            onPress={() => {
              setAcceptedTerms((value) => !value);
              setErrors((current) => ({ ...current, terms: undefined }));
            }}
            style={screenStyles.termsRow}
          >
            <View
              style={[
                screenStyles.checkbox,
                acceptedTerms && screenStyles.checkboxChecked,
              ]}
            >
              {acceptedTerms ? (
                <Lucide name="check" size={13} color={palette.white} />
              ) : null}
            </View>
            <Text style={screenStyles.termsText}>
              I agree to the{" "}
              <Text style={screenStyles.termsEmphasis}>Terms of Service</Text>{" "}
              and <Text style={screenStyles.termsEmphasis}>Privacy Policy</Text>
              .
            </Text>
          </Pressable>
          {errors.terms ? (
            <Text style={screenStyles.errorText}>{errors.terms}</Text>
          ) : null}
        </View>

        {signup.error ? (
          <Text style={screenStyles.errorText}>
            {getApiErrorMessage(signup.error, "Unable to create your account.")}
          </Text>
        ) : null}
        <PrimaryButton
          label="Create account"
          onPress={() => void handleSubmit()}
          loading={signup.isPending}
          loadingLabel="Creating Account"
        />
      </View>
    </AuthLayout>
  );
}

function sanitizeMalaysianPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("60")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

const screenStyles = StyleSheet.create({
  form: { gap: 17 },
  roleLabel: {
    color: palette.secondaryTextSoft,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  roleOptions: { flexDirection: "row", gap: 10 },
  roleOption: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: palette.borderInputMuted,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.white,
  },
  roleOptionSelected: {
    borderColor: palette.green,
    backgroundColor: palette.greenLight,
  },
  roleOptionText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  roleOptionTextSelected: { color: palette.green },
  termsRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: palette.borderInputMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.white,
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: palette.green,
    borderColor: palette.green,
  },
  termsText: {
    flex: 1,
    color: palette.secondaryTextSoft,
    fontSize: 11,
    lineHeight: 17,
  },
  termsEmphasis: { color: palette.green, fontWeight: "700" },
  errorText: { color: palette.red, fontSize: 11, marginTop: 6, marginLeft: 27 },
  footerText: { color: palette.muted, fontSize: 12 },
  link: { color: palette.green, fontSize: 12, fontWeight: "700" },
});
