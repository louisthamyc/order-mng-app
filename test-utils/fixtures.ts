import type { Order } from "../services/orders";

let nextId = 1;

/** Builds an order with sensible defaults. Override only what a test cares about. */
export function makeOrder(overrides: Partial<Order> = {}): Order {
  const now = new Date().toISOString();
  const id = nextId++;
  return {
    order_id: `ORD-${String(id).padStart(4, "0")}`,
    created_at: now,
    completed_at: null,
    client_name: "Test Client",
    client_address: "1 Jalan Test, Kuala Lumpur",
    client_phone: "60123456789",
    assignor_id: "USR-0001",
    assignee_id: "USR-1001",
    status: "Processing",
    assign_at: null,
    priority: "Normal",
    total_amount: 100,
    currency: "MYR",
    notes: "",
    updated_at: now,
    ...overrides,
  };
}
