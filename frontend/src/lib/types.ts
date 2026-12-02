// Hand-written mirrors of the backend Pydantic models (backend/models/*.py) — keep in sync.

export interface Variant {
  label: string;
  price: number;
}

export interface MenuItemInput {
  name: string;
  category: string;
  description: string;
  image_id: string | null;
  variants: Variant[];
  options: string[];
  option_label: string;
  tag: string;
  available: boolean;
}

export interface MenuItem extends MenuItemInput {
  id: string;
  sort: number;
  created_at: string;
}

export type OrderStatus = "verifying" | "paid" | "preparing" | "ready" | "completed" | "rejected";

export interface OrderLineIn {
  item_id: string;
  variant: string;
  option: string;
  qty: number;
}

// Only one payment mode: the customer pays at the counter.
export type PaymentMethod = "counter";

export interface OrderCreate {
  customer_name: string;
  phone: string;
  table: string;
  note: string;
  items: OrderLineIn[];
}

export interface PinChange {
  current_pin: string;
  new_pin: string;
}

export interface OrderLine {
  item_id: string;
  name: string;
  variant: string;
  option: string;
  price: number;
  qty: number;
  image_id: string | null;
}

export interface Order {
  id: string;
  code: string;
  customer_name: string;
  phone: string;
  table: string;
  note: string;
  payment_method: PaymentMethod;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface StatusUpdate {
  status: OrderStatus;
}

export interface OwnerStats {
  date: string;
  orders_today: number;
  revenue_today: number;
  to_verify: number;
  in_kitchen: number;
}

export interface Settings {
  table_count: number;
}

export interface OkResponse {
  ok: boolean;
}

export interface CutoutResponse {
  image_id: string;
}

export const imageUrl = (id: string | null | undefined) => (id ? `/api/images/${id}` : "");

export const STATUS_FLOW: OrderStatus[] = ["verifying", "paid", "preparing", "ready", "completed"];

export const STATUS_META: Record<OrderStatus, { label: string; short: string; color: string }> = {
  verifying: { label: "Pay at counter", short: "Pay at counter", color: "#E0A96D" },
  paid: { label: "Paid / Confirmed", short: "Paid", color: "#52B788" },
  preparing: { label: "Preparing", short: "Preparing", color: "#70A9FF" },
  ready: { label: "Ready at counter", short: "Ready", color: "#9D4EDD" },
  completed: { label: "Completed", short: "Completed", color: "#52B788" },
  rejected: { label: "Cancelled", short: "Cancelled", color: "#EF476F" },
};
