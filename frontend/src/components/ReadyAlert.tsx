import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { BellRing } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { playChime } from "@/lib/chime";
import type { Order } from "@/lib/types";

// Watches orders; when one turns "ready" while the customer is on the page, plays a chime and shows a pop-up.
export function useReadyAlert(orders: Order[] | undefined) {
  const prev = useRef<Map<string, string> | null>(null);
  const [ready, setReady] = useState<Order | null>(null);

  useEffect(() => {
    if (!orders) return;
    const before = prev.current;
    prev.current = new Map(orders.map((o) => [o.id, o.status]));
    if (!before) return;
    const hit = orders.find((o) => o.status === "ready" && before.get(o.id) !== "ready");
    if (hit) {
      setReady(hit);
      playChime();
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Your Crave Club order is ready!", { body: `Order ${hit.code} — please collect it from the counter.` });
      }
    }
  }, [orders]);

  return { ready, dismiss: () => setReady(null) };
}

export function ReadyDialog({ order, onClose }: { order: Order | null; onClose: () => void }) {
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm border-0 bg-[#1A1513] text-center text-[#F5EFEB]" data-testid="order-ready-dialog">
        <motion.div
          initial={{ scale: 0.6, rotate: -12 }}
          animate={{ scale: 1, rotate: [0, -10, 10, -6, 6, 0] }}
          transition={{ duration: 0.8 }}
          className="mx-auto grid size-20 place-items-center rounded-full bg-[#C85A32]"
        >
          <BellRing className="size-9 text-white" />
        </motion.div>
        <DialogTitle className="mt-2 font-heading text-3xl font-bold text-[#F5EFEB]">Your order is ready!</DialogTitle>
        <DialogDescription className="text-[#D6C7BE]">
          Order <span className="font-mono font-semibold text-white" data-testid="order-ready-code">{order?.code}</span> is waiting for you. Please collect it from the
          counter.
        </DialogDescription>
        <Button data-testid="order-ready-ok-button" onClick={onClose} className="mt-2 h-12 w-full rounded-full bg-[#F5EFEB] text-[#1A1513] hover:bg-white">
          On my way!
        </Button>
      </DialogContent>
    </Dialog>
  );
}
