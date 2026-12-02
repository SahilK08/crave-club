import { ApiError } from "@/lib/api";

export const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function errMsg(e: unknown, fallback = "Something went wrong, please try again"): string {
  if (e instanceof ApiError) {
    const body = e.body as { detail?: unknown } | null;
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail) && body.detail.length) {
      const first = body.detail[0] as { msg?: string; loc?: unknown[] };
      const field = Array.isArray(first.loc) ? String(first.loc[first.loc.length - 1]) : "";
      return `${field ? field.replace(/_/g, " ") + ": " : ""}${first.msg ?? fallback}`;
    }
  }
  return fallback;
}

export function tableFromStorage(): string {
  return sessionStorage.getItem("cc-table") ?? "";
}
