import { apiClient } from "./api/client";
import { useApiMutation, useApiQuery } from "./api/hooks";
import type { AxiosInstance } from "axios";

export type Order = {
  order_id: string;
  created_at: string;
  completed_at: string | null;
  client_name: string;
  client_address: string;
  client_phone: string;
  assignor_id: string;
  assignee_id: string;
  status: string;
  assign_at: string | null;
  priority: string;
  total_amount: number;
  currency: string;
  notes: string;
  updated_at: string;
};
export type OrderResponse = Order[] | { orders: Order[] };
export type CreateOrderInput = Pick<
  Order,
  | "assignor_id"
  | "assignee_id"
  | "status"
  | "priority"
  | "total_amount"
  | "currency"
  | "notes"
  | "client_name"
  | "client_address"
  | "client_phone"
>;

export const ORDER_STATUSES = [
  "Pending",
  "Processing",
  "Delivered",
  "Cancelled",
] as const;
export const WORKER_ORDER_STATUSES = ["Delivered", "Failed"] as const;
export type OrderStatus =
  | (typeof ORDER_STATUSES)[number]
  | (typeof WORKER_ORDER_STATUSES)[number];
export type UpdateOrderStatusInput = { orderId: string; status: OrderStatus };

export const ordersApi = {
  async list(
    api: AxiosInstance = apiClient,
    signal?: AbortSignal,
  ): Promise<Order[]> {
    const response = await api.get<OrderResponse>("/orders", { signal });
    return Array.isArray(response.data) ? response.data : response.data.orders;
  },

  async create(
    order: CreateOrderInput,
    api: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await api.post("/orders", order);
    return response.data;
  },

  async listAssigned(
    api: AxiosInstance = apiClient,
    signal?: AbortSignal,
  ): Promise<Order[]> {
    const response = await api.get<OrderResponse>("/orders/assigned", {
      signal,
    });
    return Array.isArray(response.data) ? response.data : response.data.orders;
  },

  async getStatus(
    orderId: string,
    api: AxiosInstance = apiClient,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const response = await api.get(`/orders/${orderId}/status`, { signal });
    return response.data;
  },

  async patchAssignedStatus(
    { orderId, status }: UpdateOrderStatusInput,
    api: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await api.patch(`/orders/assigned/${orderId}/status`, {
      status: status.toLowerCase(),
    });
    return response.data;
  },

  async updateStatus(
    { orderId, status }: UpdateOrderStatusInput,
    api: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await api.patch(`/orders/${orderId}/status`, {
      order_id: orderId,
      status: status.toLowerCase(),
    });
    return response.data;
  },
};

export function useOrders() {
  return useApiQuery<Order[], readonly ["orders", "list"]>({
    queryKey: ["orders", "list"] as const,
    queryFn: ({ api, signal }) => ordersApi.list(api, signal),
  });
}

export function useCreateOrder() {
  return useApiMutation<unknown, CreateOrderInput>({
    mutationFn: (order, api) => ordersApi.create(order, api),
    invalidateKeys: [["orders"]],
  });
}

export function useVisibleOrders(isAdmin: boolean) {
  const scope = isAdmin ? "list" : "assigned";
  return useApiQuery<Order[], readonly ["orders", "list" | "assigned"]>({
    queryKey: ["orders", scope] as const,
    queryFn: ({ api, signal }) =>
      isAdmin
        ? ordersApi.list(api, signal)
        : ordersApi.listAssigned(api, signal),
  });
}

export function useOrderStatus(orderId: string | null) {
  return useApiQuery<unknown, readonly ["orders", "status", string | null]>({
    queryKey: ["orders", "status", orderId] as const,
    queryFn: ({ api, signal }) => {
      if (!orderId) throw new Error("An order ID is required.");
      return ordersApi.getStatus(orderId, api, signal);
    },
    enabled: Boolean(orderId),
  });
}

export function usePatchAssignedOrderStatus() {
  return useApiMutation<unknown, UpdateOrderStatusInput>({
    mutationFn: (input, api) => ordersApi.patchAssignedStatus(input, api),
    invalidateKeys: [["orders"]],
  });
}

export function useUpdateOrderStatus() {
  return useApiMutation<unknown, UpdateOrderStatusInput>({
    mutationFn: (input, api) => ordersApi.updateStatus(input, api),
    invalidateKeys: [["orders"]],
  });
}
