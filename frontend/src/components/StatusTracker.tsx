import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_FLOW, STATUS_META, type OrderStatus } from "@/lib/types";

// 5-stage live tracker shown to the customer.
export default function StatusTracker({ status }: { status: OrderStatus }) {
  if (status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-[#EF476F]/40 bg-[#EF476F]/10 p-4" data-testid="order-rejected-banner">
        <X className="mt-0.5 size-5 text-[#C2183F]" />
        <div>
          <p className="font-semibold text-[#9E1233]">This order was cancelled</p>
          <p className="text-sm text-[#7A2A3A]">Please talk to the staff at the counter.</p>
        </div>
      </div>
    );
  }
  const current = STATUS_FLOW.indexOf(status);
  return (
    <ol className="relative space-y-0" aria-live="polite" data-testid="order-status-tracker">
      {STATUS_FLOW.map((s, i) => {
        const done = i < current || status === "completed";
        const active = i === current && status !== "completed";
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0" data-testid={`status-step-${s}`} data-state={done ? "done" : active ? "active" : "todo"}>
            {i < STATUS_FLOW.length - 1 && (
              <span className={cn("absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5", i < current ? "bg-[#C85A32]" : "bg-[#E3D5CA]")} />
            )}
            <span
              className={cn(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold",
                done && "border-[#C85A32] bg-[#C85A32] text-white",
                active && "animate-status-pulse border-[#C85A32] bg-white text-[#C85A32]",
                !done && !active && "border-[#E3D5CA] bg-white text-[#B5A89D]",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <div className="pt-1">
              <p className={cn("font-medium", !done && !active && "text-[#9C8F85]")}>{STATUS_META[s].label}</p>
              {active && (
                <p className="text-sm text-[#635853]">
                  {s === "verifying" && "Please pay first on counter to confirm your order."}
                  {s === "paid" && "Payment received. Your order is in the queue."}
                  {s === "preparing" && "Your food is being made right now."}
                  {s === "ready" && "Ready! Please collect it from the counter."}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
