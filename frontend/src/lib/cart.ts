import { useSyncExternalStore } from "react";

// Tiny localStorage-backed cart store (no backend round trip until checkout).
export interface CartLine {
  key: string;
  item_id: string;
  name: string;
  variant: string;
  option: string;
  price: number;
  qty: number;
  image_id: string | null;
}

const KEY = "cc-cart";
const listeners = new Set<() => void>();

function load(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as CartLine[];
  } catch {
    return [];
  }
}

let lines: CartLine[] = load();

function emit(next: CartLine[]) {
  lines = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const cart = {
  add(line: Omit<CartLine, "key" | "qty">, qty = 1) {
    const key = `${line.item_id}|${line.variant}|${line.option}`;
    const found = lines.find((l) => l.key === key);
    emit(
      found
        ? lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l))
        : [...lines, { ...line, key, qty }],
    );
  },
  setQty(key: string, qty: number) {
    emit(qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l)));
  },
  clear() {
    emit([]);
  },
};

export function useCart(): CartLine[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => lines,
  );
}

export const cartTotal = (ls: CartLine[]) => ls.reduce((s, l) => s + l.price * l.qty, 0);
export const cartCount = (ls: CartLine[]) => ls.reduce((s, l) => s + l.qty, 0);

// Orders placed from this browser, so customers can come back to their status.
const ORDERS_KEY = "cc-orders";
export function rememberOrder(id: string) {
  const ids = myOrderIds().filter((x) => x !== id);
  localStorage.setItem(ORDERS_KEY, JSON.stringify([id, ...ids].slice(0, 20)));
}
export function myOrderIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}
