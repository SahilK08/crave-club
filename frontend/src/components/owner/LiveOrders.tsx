import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiGet, apiPatch } from "@/lib/api";
import { errMsg, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { STATUS_META, type Order, type OrderStatus } from "@/lib/types";

type Filter = "active" | "verifying" | "done" | "rejected" | "all";
const FILTERS: { id: Filter; label: string; match: (s: OrderStatus) => boolean }[] = [
  { id: "active", label: "Active", match: (s) => ["verifying", "paid", "preparing", "ready"].includes(s) },
  { id: "verifying", label: "Unpaid", match: (s) => s === "verifying" },
  { id: "done", label: "Completed", match: (s) => s === "completed" },
  { id: "rejected", label: "Rejected", match: (s) => s === "rejected" },
  { id: "all", label: "All", match: () => true },
];

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  verifying: { to: "paid", label: "Payment received" },
  paid: { to: "preparing", label: "Start preparing" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "completed", label: "Complete" },
};

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    o.start();
    o.stop(ctx.currentTime + 0.7);
  } catch {
    /* audio not allowed yet */
  }
}

export default function LiveOrders() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("active");
  const q = useQuery({ queryKey: ["owner", "orders"], queryFn: () => apiGet<Order[]>("/owner/orders"), refetchInterval: 4000 });
  const orders = q.isError ? [] : (q.data ?? []);
  const seen = useRef<Set<string> | null>(null);

  // Ping the owner when a brand-new order arrives.
  useEffect(() => {
    if (!q.data) return;
    if (seen.current === null) {
      seen.current = new Set(q.data.map((o) => o.id));
      return;
    }
    const fresh = q.data.filter((o) => !seen.current!.has(o.id));
    fresh.forEach((o) => {
      seen.current!.add(o.id);
      toast.info(`New order ${o.code} · ${money(o.total)}`, {
        description: `${o.customer_name}${o.table ? " · Table " + o.table : ""} — collect payment at counter`,
      });
    });
    if (fresh.length) beep();
  }, [q.data]);

  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => apiPatch<Order>(`/owner/orders/${id}`, { status }),
    onSuccess: (o) => {
      toast.success(`${o.code} → ${STATUS_META[o.status].label}`);
      void qc.invalidateQueries({ queryKey: ["owner", "orders"] });
      void qc.invalidateQueries({ queryKey: ["owner", "stats"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const list = orders.filter((o) => FILTERS.find((f) => f.id === filter)!.match(o.status));

  return (
    <div data-testid="live-orders">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
        {FILTERS.map((f) => {
          const n = orders.filter((o) => f.match(o.status)).length;
          return (
            <button
              key={f.id}
              type="button"
              data-testid={`orders-filter-${f.id}`}
              onClick={() => setFilter(f.id)}
              className={cn(
                "min-h-[38px] shrink-0 rounded-full border px-4 text-xs font-semibold uppercase tracking-wider transition-colors duration-200",
                filter === f.id ? "border-[#C85A32] bg-[#C85A32] text-white" : "border-[#2C2825] bg-[#181715] text-[#A89F91] hover:text-white",
              )}
            >
              {f.label} <span className="ml-1 font-mono opacity-80">{n}</span>
            </button>
          );
        })}
      </div>

      {q.isPending && <div className="mt-4 h-40 animate-pulse rounded-2xl bg-[#181715]" />}
      {q.isError && <p className="mt-6 text-[#A89F91]">Couldn't load orders. Retrying…</p>}
      {!q.isPending && list.length === 0 && (
        <p className="mt-10 text-center text-[#A89F91]" data-testid="orders-empty">
          No orders here yet. New orders appear automatically.
        </p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((o) => {
          const meta = STATUS_META[o.status];
          const next = NEXT[o.status];
          return (
            <article
              key={o.id}
              data-testid={`owner-order-${o.code}`}
              className={cn("flex flex-col rounded-2xl border bg-[#181715] p-4", o.status === "verifying" ? "border-[#E0A96D]/60" : "border-[#2C2825]")}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-lg font-semibold" data-testid="owner-order-code">{o.code}</p>
                  <p className="text-xs text-[#A89F91]">{formatDistanceToNow(new Date(o.created_at), { addSuffix: true })}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {o.table && <span className="rounded-full bg-[#F5EFEB] px-2.5 py-0.5 text-xs font-bold text-[#0F0E0D]">Table {o.table}</span>}
                  <span
                    data-testid="owner-order-status"
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
                  >
                    {meta.label}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="font-medium">{o.customer_name}</span>
                <a href={`tel:${o.phone}`} className="flex items-center gap-1 text-[#A89F91] hover:text-white">
                  <Phone className="size-3.5" /> {o.phone}
                </a>
              </div>

              <ul className="mt-3 space-y-1 border-y border-[#2C2825] py-3 text-sm">
                {o.items.map((l, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span>
                      <span className="font-mono text-[#C85A32]">{l.qty}×</span> {l.name}
                      <span className="text-[#A89F91]">
                        {" "}
                        · {l.variant}
                        {l.option ? ` · ${l.option}` : ""}
                      </span>
                    </span>
                    <span className="font-mono text-[#A89F91]">{money(l.price * l.qty)}</span>
                  </li>
                ))}
                {o.note && <li className="pt-1 text-xs italic text-[#E0A96D]">Note: {o.note}</li>}
              </ul>

              <div className="mt-3 flex items-center justify-between gap-2">
                {o.status === "verifying" || o.status === "rejected" ? (
                  <span data-testid="owner-order-payment" className="rounded-lg bg-[#24211E] px-2 py-1 text-xs text-[#E0A96D]">
                    Pay at counter · collect {money(o.total)}
                  </span>
                ) : (
                  <span data-testid="owner-order-payment" className="rounded-lg bg-[#52B788]/15 px-2 py-1 text-xs text-[#52B788]">
                    Paid at counter ✓
                  </span>
                )}
                <span className="font-mono text-xl font-semibold" data-testid="owner-order-total">{money(o.total)}</span>
              </div>

              {(next || o.status === "verifying" || o.status === "rejected") && (
                <div className="mt-4 flex gap-2">
                  {next && (
                    <Button
                      data-testid={`order-action-${next.to}`}
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: o.id, status: next.to })}
                      className="h-11 flex-1 rounded-xl text-white"
                      style={{ backgroundColor: STATUS_META[next.to].color }}
                    >
                      {next.label}
                    </Button>
                  )}
                  {o.status === "verifying" && (
                    <Button
                      variant="outline"
                      data-testid="order-action-rejected"
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: o.id, status: "rejected" })}
                      className="h-11 rounded-xl border-[#EF476F]/50 text-[#EF476F] hover:bg-[#EF476F]/10"
                    >
                      Reject
                    </Button>
                  )}
                  {o.status === "rejected" && (
                    <Button
                      variant="outline"
                      data-testid="order-action-reopen"
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: o.id, status: "verifying" })}
                      className="h-11 flex-1 rounded-xl"
                    >
                      Re-open (awaiting payment)
                    </Button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
