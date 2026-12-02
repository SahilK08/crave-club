import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Store } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { cart, cartTotal, rememberOrder, useCart } from "@/lib/cart";
import { errMsg, money } from "@/lib/format";
import { imageUrl, type Order, type OrderCreate } from "@/lib/types";

type Step = "cart" | "details" | "pay";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  table: string;
}

export default function CartSheet({ open, onOpenChange, table }: Props) {
  const lines = useCart();
  const total = cartTotal(lines);
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("cart");
  const [name, setName] = useState(() => localStorage.getItem("cc-name") ?? "");
  const [phone, setPhone] = useState(() => localStorage.getItem("cc-phone") ?? "");
  const [tableNo, setTableNo] = useState(table);
  const [note, setNote] = useState("");

  const phoneDigits = phone.replace(/\D/g, "");
  const detailsOk = name.trim().length > 0 && phoneDigits.length >= 10 && phoneDigits.length <= 12;

  const draft = (): OrderCreate => {
    localStorage.setItem("cc-name", name.trim());
    localStorage.setItem("cc-phone", phoneDigits);
    return {
      customer_name: name.trim(),
      phone: phoneDigits,
      table: tableNo.trim(),
      note: note.trim(),
      items: lines.map((l) => ({ item_id: l.item_id, variant: l.variant, option: l.option, qty: l.qty })),
    };
  };

  const place = useMutation({
    mutationFn: (body: OrderCreate) => apiPost<Order>("/orders", body),
    onSuccess: (o) => {
      rememberOrder(o.id);
      cart.clear();
      setStep("cart");
      onOpenChange(false);
      // The order page shows the "please pay first at the counter" pop-up.
      navigate(`/order/${o.id}`, { state: { justPlaced: true } });
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const effectiveStep: Step = lines.length === 0 ? "cart" : step;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="gap-0 overflow-y-auto bg-[#FAF7F5] p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md" data-testid="cart-sheet">
        <SheetHeader className="border-b border-[#E3D5CA] px-5 py-4">
          <div className="flex items-center gap-2">
            {effectiveStep !== "cart" && (
              <button
                type="button"
                aria-label="Back"
                data-testid="checkout-back-button"
                onClick={() => setStep(effectiveStep === "pay" ? "details" : "cart")}
                className="grid size-9 place-items-center rounded-full hover:bg-[#EDE0D4]"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <SheetTitle className="font-heading text-xl">
              {effectiveStep === "cart" ? "Your cart" : effectiveStep === "details" ? "Your details" : "Payment"}
            </SheetTitle>
          </div>
          <SheetDescription className="text-[#615752]">
            {effectiveStep === "pay"
              ? "Pay at the counter to confirm your order."
              : tableNo
                ? `Ordering for Table ${tableNo}`
                : "Crave Club"}
          </SheetDescription>
        </SheetHeader>

        {effectiveStep === "cart" && (
          <div className="flex flex-1 flex-col px-5 py-4">
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center text-[#635853]" data-testid="cart-empty">
                <ShoppingBag className="size-10 opacity-50" />
                <p>Your cart is empty. Swipe the menu and tap “Add to cart”.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {lines.map((l) => (
                  <li key={l.key} className="flex items-center gap-3 rounded-2xl border border-[#E3D5CA] bg-white p-3" data-testid="cart-line">
                    <img src={imageUrl(l.image_id)} alt="" className="size-14 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium" data-testid="cart-line-name">{l.name}</p>
                      <p className="text-xs text-[#635853]">
                        {l.variant}
                        {l.option ? ` · ${l.option}` : ""}
                      </p>
                      <p className="font-mono text-sm font-semibold text-[#C85A32]">{money(l.price * l.qty)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" aria-label="Decrease" data-testid="cart-line-decrease" onClick={() => cart.setQty(l.key, l.qty - 1)} className="grid size-9 place-items-center rounded-full border border-[#E3D5CA] hover:bg-[#EDE0D4]">
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-sm" data-testid="cart-line-qty">{l.qty}</span>
                      <button type="button" aria-label="Increase" data-testid="cart-line-increase" onClick={() => cart.setQty(l.key, l.qty + 1)} className="grid size-9 place-items-center rounded-full border border-[#E3D5CA] hover:bg-[#EDE0D4]">
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {lines.length > 0 && (
              <div className="mt-auto pt-6">
                <div className="flex items-center justify-between border-t border-dashed border-[#D8C7B8] pt-4">
                  <span className="text-sm uppercase tracking-[0.2em] text-[#635853]">Total</span>
                  <span className="font-heading text-2xl font-bold" data-testid="cart-total">{money(total)}</span>
                </div>
                <Button data-testid="checkout-button" onClick={() => setStep("details")} className="mt-4 h-12 w-full rounded-full bg-[#1A1513] text-base text-[#F5EFEB] hover:bg-[#C85A32]">
                  Checkout
                </Button>
              </div>
            )}
          </div>
        )}

        {effectiveStep === "details" && (
          <div className="space-y-4 px-5 py-5">
            <div className="space-y-1.5">
              <Label htmlFor="cc-name">Your name</Label>
              <Input id="cc-name" data-testid="checkout-name-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Riya" className="h-11 bg-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cc-phone">Phone number</Label>
              <Input id="cc-phone" data-testid="checkout-phone-input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" className="h-11 bg-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cc-table">Table number</Label>
              <Input id="cc-table" data-testid="checkout-table-input" value={tableNo} onChange={(e) => setTableNo(e.target.value)} placeholder="Optional (takeaway)" className="h-11 bg-white" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cc-note">Note for the kitchen</Label>
              <Input id="cc-note" data-testid="checkout-note-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Less ice, extra spicy…" className="h-11 bg-white" />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[#EDE0D4] px-4 py-3">
              <span className="text-sm text-[#635853]">To pay</span>
              <span className="font-heading text-xl font-bold">{money(total)}</span>
            </div>
            <Button data-testid="checkout-continue-button" disabled={!detailsOk} onClick={() => setStep("pay")} className="h-12 w-full rounded-full bg-[#1A1513] text-base text-[#F5EFEB] hover:bg-[#C85A32]">
              Continue to payment
            </Button>
          </div>
        )}

        {effectiveStep === "pay" && (
          <div className="space-y-5 px-5 py-5">
            <div className="rounded-3xl bg-[#1A1513] p-5 text-[#F5EFEB]" data-testid="pay-at-counter-panel">
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#E0A96D]">Payment mode</p>
              <div
                role="radio"
                aria-checked="true"
                data-testid="payment-method-counter"
                className="mt-3 flex items-center gap-3 rounded-2xl border border-[#E0A96D]/60 bg-white/5 p-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#C85A32]">
                  <Store className="size-5 text-white" />
                </span>
                <div className="flex-1">
                  <p className="font-semibold">Pay at counter</p>
                  <p className="text-xs text-[#D6C7BE]">Cash or any mode at the counter</p>
                </div>
                <span className="grid size-6 place-items-center rounded-full bg-[#E0A96D] text-[#1A1513]">
                  <Check className="size-3.5" />
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <span className="text-sm text-[#D6C7BE]">Amount to pay</span>
                <span className="font-heading text-4xl font-bold" data-testid="payment-amount">{money(total)}</span>
              </div>
              <Button
                data-testid="confirm-order-button"
                disabled={place.isPending}
                onClick={() => place.mutate(draft())}
                className="mt-4 h-12 w-full rounded-full bg-[#C85A32] text-base text-white hover:bg-[#A9482A]"
              >
                {place.isPending ? "Placing order…" : "Place order"}
              </Button>
              <p className="mt-3 text-xs leading-relaxed text-[#A89F91]">
                After placing the order, please pay at the counter. Your order is confirmed once the cafe receives your payment.
              </p>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
