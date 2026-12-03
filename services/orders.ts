import { apiClient } from "./api/client";
import { useApiMutation, useApiQuery } from "./api/hooks";
import type { AxiosInstance } from "axios";

export type Order = {
  order_id: string;
  created_at: string;
  completed_at: string;
  client_name: string;
  client_address: string;
  client_phone: string;
  assignor_id: string;
  assignee_id: string;
  status: string;
  order_number: string;
  assign_at: string;
  priority: string;
  total_amount: string;
  currency: string;
  notes: string;
  updated_at: string;
};
type OrderRequest = { id: string; status: string };
type OrderResponse = { orders: Order[] };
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
    req: OrderRequest,
    api: AxiosInstance = apiClient,
  ): Promise<OrderResponse> {
    const response = await api.post("/orders", req);
    return response.data;
  },

  async create(
    order: CreateOrderInput,
    api: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await api.post("/create-orders", order);
    return response.data;
  },
};

export function useOrders(req: OrderRequest) {
  return useApiQuery<unknown, readonly ["orders", "list", OrderRequest]>({
    queryKey: ["orders", "list", req] as const,
    queryFn: ({ api }) => ordersApi.list(req, api),
  });
}

export function useCreateOrder() {
  return useApiMutation<unknown, CreateOrderInput>({
    mutationFn: (order, api) => ordersApi.create(order, api),
    invalidateKeys: [["orders"]],
  });
}
