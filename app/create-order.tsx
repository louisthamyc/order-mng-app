import { useState } from "react";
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
import { useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Card, Header, Screen } from "../components/ui";
import { PrimaryButton } from "../components/button";
import { useCreateOrder } from "../services/orders";
import { useWorkers } from "../services/users";
import type { CreateOrderInput } from "../services/orders";
import { getApiErrorMessage } from "../services/api/error-message";
import { useAuth } from "../utils/auth-context";
import palette from "../utils/colors";

const priorities = ["Low", "Normal", "High", "Urgent"];

export default function CreateOrderScreen() {
  const router = useRouter();
  const { userId } = useAuth();
  const createOrder = useCreateOrder();
  const workers = useWorkers();
  const assignees = workers.data ?? [];
  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [isAssigneeListOpen, setIsAssigneeListOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("MYR");
  const [priority, setPriority] = useState("Normal");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const selectedAssignee = assignees.find(
    (assignee) => assignee.id === assigneeId,
  );

  async function handleSubmit() {
    const parsedAmount = Number(amount.trim());
    if (
      !clientName.trim() ||
      !clientAddress.trim() ||
      !clientPhone.trim() ||
      !assigneeId.trim()
    ) {
      setFormError("Add the client details and select an assignee to continue.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("Enter an order total greater than zero.");
      return;
    }
    if (!userId) {
      setFormError(
        "Your account is missing an assignor ID. Sign in again to continue.",
      );
      return;
    }

    setFormError("");
    const order: CreateOrderInput = {
      client_name: clientName.trim(),
      client_address: clientAddress.trim(),
      client_phone: `60${clientPhone}`,
      assignor_id: userId,
      assignee_id: assigneeId.trim(),
      status: "Processing",
      priority,
      total_amount: parsedAmount,
      currency: currency.trim().toUpperCase(),
      notes: notes.trim(),
    };

    try {
      await createOrder.mutateAsync(order);
      router.replace("/(tabs)/orders");
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "We couldn't create this order. Try again."),
      );
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Screen style={styles.screenContent}>
        <Header
          eyebrow="ORDERS"
          title="Create order"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back to orders"
              onPress={() => router.back()}
              style={styles.closeButton}
            >
              <Lucide name="x" size={19} color={palette.secondaryText} />
            </Pressable>
          }
        />

        <View style={styles.intro}>
          <Text style={styles.introTitle}>Order details</Text>
          <Text style={styles.introCopy}>
            Add the customer and assignment information for this order.
          </Text>
        </View>

        <Card style={styles.formCard}>
          <Field
            label="Client name"
            value={clientName}
            onChangeText={setClientName}
            placeholder="Enter client name"
            autoCapitalize="words"
          />
          <Field
            label="Client address"
            value={clientAddress}
            onChangeText={setClientAddress}
            placeholder="Enter client address"
            multiline
            autoCapitalize="sentences"
          />
          <View style={styles.field}>
            <Text style={styles.label}>Client phone number</Text>
            <View style={styles.phoneInput}>
              <Text style={styles.phonePrefix}>+60</Text>
              <TextInput
                accessibilityLabel="Client phone number"
                value={clientPhone}
                onChangeText={(value) =>
                  setClientPhone(sanitizeClientPhone(value))
                }
                placeholder="Enter phone number"
                placeholderTextColor={palette.placeholderMuted}
                keyboardType="phone-pad"
                style={styles.phoneNumberInput}
              />
            </View>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Assignee</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Select assignee"
              accessibilityState={{ expanded: isAssigneeListOpen }}
              onPress={() => setIsAssigneeListOpen((open) => !open)}
              style={styles.assigneeTrigger}
            >
              <View style={styles.assigneeTriggerText}>
                <Text
                  style={
                    selectedAssignee
                      ? styles.assigneeName
                      : styles.assigneePlaceholder
                  }
                >
                  {selectedAssignee?.name ?? "Select an assignee"}
                </Text>
              </View>
              <Lucide
                name={isAssigneeListOpen ? "chevron-up" : "chevron-down"}
                size={17}
                color={palette.muted}
              />
            </Pressable>
            {isAssigneeListOpen ? (
              <ScrollView style={styles.assigneeOptions}>
                {workers.isPending ? (
                  <Text style={styles.assigneeStatus}>Loading workers...</Text>
                ) : null}
                {workers.isError ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry loading workers"
                    onPress={() => void workers.refetch()}
                  >
                    <Text style={styles.assigneeStatus}>
                      {getApiErrorMessage(
                        workers.error,
                        "We couldn't load workers.",
                      )}{" "}
                      Tap to retry.
                    </Text>
                  </Pressable>
                ) : null}
                {workers.isSuccess && assignees.length === 0 ? (
                  <Text style={styles.assigneeStatus}>No workers available</Text>
                ) : null}
                {assignees.map((assignee, index) => (
                  <Pressable
                    key={assignee.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${assignee.name}, ${assignee.id}`}
                    accessibilityState={{
                      selected: assignee.id === assigneeId,
                    }}
                    onPress={() => {
                      setAssigneeId(assignee.id);
                      setIsAssigneeListOpen(false);
                    }}
                    style={[
                      styles.assigneeOption,
                      index < assignees.length - 1 &&
                        styles.assigneeOptionBorder,
                    ]}
                  >
                    <View style={styles.assigneeAvatar}>
                      <Text style={styles.assigneeAvatarText}>
                        {assignee.name.slice(0, 1)}
                      </Text>
                    </View>
                    <View style={styles.assigneeOptionText}>
                      <Text style={styles.assigneeName}>{assignee.name}</Text>
                      <Text style={styles.assigneeId}>{assignee.id}</Text>
                    </View>
                    {assignee.id === assigneeId ? (
                      <Lucide name="check" size={16} color={palette.green} />
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </View>
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Field
                label="Total amount"
                value={amount}
                onChangeText={(value) => setAmount(sanitizeAmount(value))}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.currencyField}>
              <Field
                label="Currency"
                value={currency}
                onChangeText={setCurrency}
                placeholder="MYR"
                autoCapitalize="characters"
                maxLength={3}
                editable={false}
              />
            </View>
          </View>

          <ChoiceGroup
            label="Priority"
            options={priorities}
            selected={priority}
            onSelect={setPriority}
          />
          <Field
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Add a note for this order"
            multiline
          />

          {formError ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {formError}
            </Text>
          ) : null}
          <PrimaryButton
            label="Create order"
            onPress={() => void handleSubmit()}
            loading={createOrder.isPending}
            loadingLabel="Creating order..."
          />
        </Card>
        <Text style={styles.helper}>
          Created and updated times are added automatically.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  ...inputProps
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={palette.placeholderMuted}
        style={[styles.input, inputProps.multiline && styles.multilineInput]}
      />
    </View>
  );
}

function sanitizeAmount(value: string) {
  const numericValue = value.replace(/[^\d.]/g, "");
  const decimalIndex = numericValue.indexOf(".");
  if (decimalIndex === -1) return numericValue;

  return `${numericValue.slice(0, decimalIndex + 1)}${numericValue
    .slice(decimalIndex + 1)
    .replace(/\./g, "")}`;
}

function sanitizeClientPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("60")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function ChoiceGroup({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === option }}
            onPress={() => onSelect(option)}
            style={[
              styles.choice,
              selected === option && styles.choiceSelected,
            ]}
          >
            <Text
              style={[
                styles.choiceText,
                selected === option && styles.choiceTextSelected,
              ]}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1 },
  screenContent: { paddingBottom: 30 },
  intro: { gap: 4, marginTop: -8, marginBottom: -8 },
  introTitle: { color: palette.ink, fontSize: 17, fontWeight: "700" },
  introCopy: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  formCard: { gap: 16 },
  field: { gap: 7 },
  assigneeTrigger: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.white,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  assigneeTriggerText: { flex: 1, gap: 2 },
  assigneePlaceholder: { color: palette.placeholderMuted, fontSize: 13 },
  assigneeName: { color: palette.ink, fontSize: 13, fontWeight: "600" },
  assigneeId: { color: palette.muted, fontSize: 11 },
  assigneeOptions: {
    position: "absolute",
    overflow: "hidden",
    backgroundColor: palette.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.borderInput,
    width: "100%",
    zIndex: 100,
    top: 80,
    maxHeight: 186,
  },
  assigneeOption: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 11,
  },
  assigneeStatus: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 17,
    padding: 14,
  },
  assigneeOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  assigneeAvatar: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: palette.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },
  assigneeAvatarText: { color: palette.green, fontSize: 14, fontWeight: "700" },
  assigneeOptionText: { flex: 1, gap: 3 },
  label: { color: palette.authLabel, fontSize: 12, fontWeight: "700" },
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.white,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: palette.ink,
    fontSize: 13,
  },
  phoneInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
  },
  phonePrefix: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "600",
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: palette.borderInput,
  },
  phoneNumberInput: {
    flex: 1,
    minHeight: 44,
    paddingLeft: 12,
    color: palette.ink,
    fontSize: 13,
  },
  multilineInput: { minHeight: 88, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-end" },
  halfField: { flex: 1 },
  currencyField: { width: 88 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    minHeight: 36,
    justifyContent: "center",
    borderRadius: 99,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
  },
  choiceSelected: {
    backgroundColor: palette.greenLight,
    borderColor: palette.green,
  },
  choiceText: { color: palette.secondaryText, fontSize: 11, fontWeight: "600" },
  choiceTextSelected: { color: palette.green, fontWeight: "700" },
  errorText: { color: palette.red, fontSize: 12, lineHeight: 17 },
  helper: {
    color: palette.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: -10,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.borderCard,
  },
});
