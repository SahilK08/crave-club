import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowLeft, BellRing } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import StatusTracker from "@/components/StatusTracker";
import PayAtCounterDialog from "@/components/PayAtCounterDialog";
import { ReadyDialog, useReadyAlert } from "@/components/ReadyAlert";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { enableSound, soundReady } from "@/lib/chime";
import { money } from "@/lib/format";
import { imageUrl, STATUS_META, type Order } from "@/lib/types";

export default function OrderStatusPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const justPlaced = (location.state as { justPlaced?: boolean } | null)?.justPlaced === true;
  const [alertsOn, setAlertsOn] = useState(soundReady);
  const q = useQuery({
    queryKey: ["order", id],
    queryFn: () => apiGet<Order>(`/orders/${id}`),
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      return s === "completed" || s === "rejected" ? false : 4000;
    },
  });
  const order = q.isError ? undefined : q.data;
  const alert = useReadyAlert(order ? [order] : undefined);
  // Drop the router state so a refresh doesn't show the pop-up again.
  const closePayPopup = () => navigate(location.pathname, { replace: true, state: null });

  return (
    <div className="grain min-h-screen bg-[#F5EFEB] text-[#1A1513]">
      <SiteHeader table={order?.table} />
      <main className="relative z-10 mx-auto max-w-xl px-4 py-8 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#635853] hover:text-[#1A1513]" data-testid="back-to-menu-link">
          <ArrowLeft className="size-4" /> Back to menu
        </Link>

        {q.isPending && <div className="mt-6 h-80 animate-pulse rounded-3xl bg-white/70" />}
        {q.isError && (
          <p className="mt-10 text-center text-[#635853]" data-testid="order-not-found">
            We couldn't load this order. Check the link or try again shortly.
          </p>
        )}

        {order && (
          <>
            <div className="mt-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C85A32]">Order</p>
                <h1 className="font-heading text-5xl font-bold" data-testid="order-code">{order.code}</h1>
              </div>
              <span
                data-testid="order-status-badge"
                className="rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white"
                style={{ backgroundColor: STATUS_META[order.status].color }}
              >
                {STATUS_META[order.status].short}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#635853]">
              {order.customer_name} · {order.table ? `Table ${order.table} · ` : ""}
              {format(new Date(order.created_at), "d MMM, h:mm a")}
            </p>

            <div className="mt-6 rounded-3xl border border-[#E3D5CA] bg-white p-5">
              <StatusTracker status={order.status} />
            </div>
            {order.status !== "completed" && order.status !== "rejected" && order.status !== "ready" && (
              <div className="mt-3 flex justify-center">
                <Button
                  variant="outline"
                  data-testid="ready-alert-enable-button"
                  onClick={() => {
                    enableSound();
                    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
                    setAlertsOn(true);
                    toast.success("We'll ring when your order is ready");
                  }}
                  className="rounded-full border-[#D8C7B8] bg-white"
                >
                  <BellRing className="size-4" /> {alertsOn ? "Ready alert is on" : "Ring me when it's ready"}
                </Button>
              </div>
            )}

            <div className="mt-4 rounded-3xl border border-[#E3D5CA] bg-white p-5">
              <ul className="space-y-3">
                {order.items.map((l, i) => (
                  <li key={i} className="flex items-center gap-3" data-testid="order-line">
                    <img src={imageUrl(l.image_id)} alt="" className="size-12 object-contain" />
                    <div className="flex-1">
                      <p className="font-medium">
                        {l.qty} × {l.name}
                      </p>
                      <p className="text-xs text-[#635853]">
                        {l.variant}
                        {l.option ? ` · ${l.option}` : ""}
                      </p>
                    </div>
                    <span className="font-mono text-sm">{money(l.price * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#D8C7B8] pt-4">
                <span className="text-xs uppercase tracking-[0.2em] text-[#635853]" data-testid="order-payment-method">
                  {order.status === "verifying" ? "Pay at counter" : order.status === "rejected" ? "Pay at counter" : "Paid at counter"}
                </span>
                <span className="font-heading text-2xl font-bold" data-testid="order-total">{money(order.total)}</span>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-[#635853]">This page updates automatically.</p>
          </>
        )}
        <PayAtCounterDialog order={order} open={justPlaced} onClose={closePayPopup} />
        <ReadyDialog order={alert.ready} onClose={alert.dismiss} />
      </main>
    </div>
  );
}
