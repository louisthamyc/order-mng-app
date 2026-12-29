import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Lucide } from "@react-native-vector-icons/lucide";
import { PrimaryButton } from "../../components/button";
import { formatOrderAmount, statusTone } from "../../components/order-card";
import { Card, Header, Pill, Screen } from "../../components/ui";
import { getApiErrorMessage } from "../../services/api/error-message";
import {
  ORDER_STATUSES,
  useVisibleOrders,
  usePatchAssignedOrderStatus,
  useUpdateOrderStatus,
  WORKER_ORDER_STATUSES,
} from "../../services/orders";
import type { OrderStatus } from "../../services/orders";
import { useAuth } from "../../utils/auth-context";
import { isAdminRole } from "../../utils/role";
import palette from "../../utils/colors";
import {
  normalize,
  parseOrderTime,
  statusLabel,
} from "../../utils/order-rules";

function formatDateTime(value?: string | null) {
  const time = parseOrderTime(value);
  if (Number.isNaN(time)) return "—";
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(time));
}

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { role } = useAuth();
  const isAdmin = isAdminRole(role);
  const { data, error, isError, isPending, refetch } =
    useVisibleOrders(isAdmin);
  const adminUpdate = useUpdateOrderStatus();
  const workerUpdate = usePatchAssignedOrderStatus();
  const updateStatus = isAdmin ? adminUpdate : workerUpdate;
  const [selected, setSelected] = useState<OrderStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const order = Array.isArray(data)
    ? data.find((item) => item.order_id === orderId)
    : undefined;

  const backButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back to orders"
      onPress={() => router.back()}
      style={styles.closeButton}
    >
      <Lucide name="arrow-left" size={19} color={palette.secondaryText} />
    </Pressable>
  );

  if (!order) {
    return (
      <Screen>
        <Header eyebrow="ORDER" title="Order details" right={backButton} />
        <Card style={styles.stateCard}>
          {isPending ? (
            <>
              <ActivityIndicator color={palette.green} />
              <Text style={styles.stateText}>Loading order…</Text>
            </>
          ) : isError ? (
            <>
              <Text style={styles.stateTitle}>Couldn’t load order</Text>
              <Text style={styles.stateText}>
                {getApiErrorMessage(error, "Something went wrong. Try again.")}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void refetch()}
              >
                <Text style={styles.link}>Try again</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.stateTitle}>Order not found</Text>
              <Text style={styles.stateText}>
                This order may have been removed.
              </Text>
            </>
          )}
        </Card>
      </Screen>
    );
  }

  const current = statusLabel(order.status);
  const isDelivered = normalize(order.status) === "delivered";
  const statusOptions: readonly OrderStatus[] = isAdmin
    ? ORDER_STATUSES
    : WORKER_ORDER_STATUSES;
  const target = selected ?? null;
  const isUnchanged =
    target === null || normalize(target) === normalize(order.status);

  async function handleUpdateStatus() {
    if (!order || target === null || isUnchanged || isDelivered) return;
    setNotice(null);
    try {
      await updateStatus.mutateAsync({
        orderId: order.order_id,
        status: target,
      });
      setSelected(null);
      setNotice(`Status updated to “${target}”.`);
    } catch (err) {
      setNotice(getApiErrorMessage(err, "We couldn't update this order."));
    }
  }

  const details: [string, string][] = [
    ["Order ID", order.order_id],
    ["Phone", order.client_phone ? `+${order.client_phone}` : "—"],
    ["Address", order.client_address || "—"],
    ["Priority", order.priority || "—"],
    ["Assignor", order.assignor_id || "—"],
    ["Assignee", order.assignee_id || "Unassigned"],
    ["Created", formatDateTime(order.created_at)],
    ["Assigned", formatDateTime(order.assign_at)],
    ["Completed", formatDateTime(order.completed_at)],
    ["Updated", formatDateTime(order.updated_at)],
  ];

  return (
    <Screen>
      <Header eyebrow="ORDER" title="Order details" right={backButton} />

      <Card style={styles.summary}>
        <Text style={styles.clientName}>{order.client_name || "Customer"}</Text>
        <Text style={styles.amount}>
          {formatOrderAmount(order.total_amount, order.currency)}
        </Text>
        <Pill label={current} tone={statusTone(order.status)} />
      </Card>

      <Card style={styles.detailsCard}>
        {details.map(([label, value]) => (
          <View key={label} style={styles.detailRow}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailValue}>{value}</Text>
          </View>
        ))}
        {order.notes ? (
          <View style={styles.notes}>
            <Text style={styles.detailLabel}>Notes</Text>
            <Text style={styles.detailValue}>{order.notes}</Text>
          </View>
        ) : null}
      </Card>

      <Card style={styles.statusCard}>
        <Text style={styles.sectionTitle}>Update status</Text>
        {isDelivered ? (
          <Text style={styles.lockedText}>
            This order has been delivered, so its status can’t be changed.
          </Text>
        ) : (
          <View style={styles.statusOptions}>
            {statusOptions.map((status) => {
              const isSelected = (target ?? current) === status;
              return (
                <Pressable
                  key={status}
                  accessibilityRole="radio"
                  accessibilityLabel={status}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setSelected(status);
                    setNotice(null);
                  }}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {status}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {notice ? (
          <Text accessibilityRole="alert" style={styles.notice}>
            {notice}
          </Text>
        ) : null}
        {isDelivered ? null : (
          <PrimaryButton
            label="Update status"
            loading={updateStatus.isPending}
            loadingLabel="Updating..."
            disabled={isUnchanged}
            onPress={() => void handleUpdateStatus()}
          />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  stateCard: { alignItems: "center", gap: 10, paddingVertical: 28 },
  stateTitle: { color: palette.ink, fontSize: 15, fontWeight: "700" },
  stateText: { color: palette.muted, fontSize: 13, textAlign: "center" },
  link: { color: palette.green, fontSize: 13, fontWeight: "700" },
  summary: { gap: 8, alignItems: "flex-start" },
  clientName: { color: palette.ink, fontSize: 20, fontWeight: "700" },
  amount: { color: palette.green, fontSize: 24, fontWeight: "700" },
  detailsCard: { gap: 14 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
  },
  detailLabel: { color: palette.muted, fontSize: 12, fontWeight: "600" },
  detailValue: {
    flexShrink: 1,
    color: palette.secondaryText,
    fontSize: 13,
    textAlign: "right",
  },
  notes: { gap: 6 },
  statusCard: { gap: 14 },
  sectionTitle: { color: palette.ink, fontSize: 15, fontWeight: "700" },
  statusOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.white,
  },
  chipSelected: {
    borderColor: palette.green,
    backgroundColor: palette.greenLight,
  },
  chipText: { color: palette.secondaryText, fontSize: 13, fontWeight: "600" },
  chipTextSelected: { color: palette.green },
  notice: { color: palette.secondaryText, fontSize: 12 },
  lockedText: { color: palette.muted, fontSize: 13 },
});
