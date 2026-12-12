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

/** Statuses a user can move an order to. */
export const ORDER_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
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

  /**
   * PLACEHOLDER: the update-status endpoint is not ready yet, so this sends no
   * request. Replace the body with the real call once the API exists. Both
   * `admin` and `worker` users may update an order's status.
   */
  async updateStatus(
    input: UpdateOrderStatusInput,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _api: AxiosInstance = apiClient,
  ): Promise<UpdateOrderStatusInput> {
    return input;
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

export function useUpdateOrderStatus() {
  // Add `invalidateKeys: [["orders"]]` when the real endpoint replaces the placeholder.
  return useApiMutation<UpdateOrderStatusInput, UpdateOrderStatusInput>({
    mutationFn: (input, api) => ordersApi.updateStatus(input, api),
  });
}
