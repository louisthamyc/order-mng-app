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
  order_number: string;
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
  | "order_number"
  | "priority"
  | "total_amount"
  | "currency"
  | "notes"
  | "client_name"
  | "client_address"
  | "client_phone"
>;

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
