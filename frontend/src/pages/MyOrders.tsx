import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronRight } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { ReadyDialog, useReadyAlert } from "@/components/ReadyAlert";
import { apiGet } from "@/lib/api";
import { myOrderIds } from "@/lib/cart";
import { money } from "@/lib/format";
import { STATUS_META, type Order } from "@/lib/types";

export default function MyOrdersPage() {
  const ids = myOrderIds();
  const q = useQuery({
    queryKey: ["my-orders", ids.join(",")],
    queryFn: () => apiGet<Order[]>(`/orders?ids=${ids.join(",")}`),
    enabled: ids.length > 0,
    refetchInterval: 4000,
  });
  const orders = q.isError ? [] : (q.data ?? []);
  const alert = useReadyAlert(q.isError ? undefined : q.data);

  return (
    <div className="grain min-h-screen bg-[#F5EFEB] text-[#1A1513]">
      <SiteHeader />
      <main className="relative z-10 mx-auto max-w-xl px-4 py-8 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C85A32]">Track</p>
        <h1 className="font-heading text-4xl font-bold">My orders</h1>
        {ids.length === 0 && (
          <p className="mt-8 text-[#635853]" data-testid="my-orders-empty">
            No orders from this phone yet. <Link to="/" className="underline">Browse the menu</Link>
          </p>
        )}
        {q.isPending && ids.length > 0 && <div className="mt-6 h-32 animate-pulse rounded-3xl bg-white/70" />}
        <ul className="mt-6 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                to={`/order/${o.id}`}
                data-testid={`my-order-${o.code}`}
                className="flex items-center gap-4 rounded-3xl border border-[#E3D5CA] bg-white p-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex-1">
                  <p className="font-heading text-xl font-bold">{o.code}</p>
                  <p className="text-sm text-[#635853]">
                    {o.items.reduce((s, l) => s + l.qty, 0)} items · {money(o.total)} · {format(new Date(o.created_at), "d MMM, h:mm a")}
                  </p>
                </div>
                <span className="rounded-full px-3 py-1 text-xs font-semibold text-white" style={{ backgroundColor: STATUS_META[o.status].color }}>
                  {STATUS_META[o.status].short}
                </span>
                <ChevronRight className="size-4 text-[#635853]" />
              </Link>
            </li>
          ))}
        </ul>
        <ReadyDialog order={alert.ready} onClose={alert.dismiss} />
      </main>
    </div>
  );
}
