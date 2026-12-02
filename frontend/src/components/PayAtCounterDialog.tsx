import { motion } from "motion/react";
import { Store } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";
import type { Order } from "@/lib/types";

// Pop-up shown right after an order is placed: the order is only confirmed once paid at the counter.
export default function PayAtCounterDialog({ order, open, onClose }: { order: Order | undefined; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open && !!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm border-0 bg-[#1A1513] text-center text-[#F5EFEB]" data-testid="pay-at-counter-dialog">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 18 }}
          className="mx-auto grid size-20 place-items-center rounded-full bg-[#C85A32]"
        >
          <Store className="size-9 text-white" />
        </motion.div>
        <DialogTitle className="mt-2 font-heading text-3xl font-bold text-[#F5EFEB]" data-testid="pay-at-counter-title">
          Please pay first on counter to confirm order
        </DialogTitle>
        <DialogDescription className="text-[#D6C7BE]" data-testid="pay-at-counter-message">
          Order <span className="font-mono font-semibold text-white" data-testid="pay-at-counter-code">{order?.code}</span> is placed. Pay{" "}
          <span className="font-semibold text-white" data-testid="pay-at-counter-amount">{order ? money(order.total) : ""}</span> at the counter — the kitchen starts once your payment is received.
        </DialogDescription>
        <Button data-testid="pay-at-counter-ok-button" onClick={onClose} className="mt-2 h-12 w-full rounded-full bg-[#F5EFEB] text-[#1A1513] hover:bg-white">
          OK, I'll pay at the counter
        </Button>
      </DialogContent>
    </Dialog>
  );
}
