import { Link } from "react-router-dom";
import { ShoppingBag, ReceiptText } from "lucide-react";
import { cartCount, useCart } from "@/lib/cart";

interface Props {
  table?: string;
  onCart?: () => void;
}

export default function SiteHeader({ table, onCart }: Props) {
  const count = cartCount(useCart());
  return (
    <header className="sticky top-0 z-40 border-b border-[#E3D5CA] bg-[#F5EFEB]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="font-heading text-2xl font-bold tracking-tight text-[#1A1513]" data-testid="brand-logo-link">
          Crave Club
        </Link>
        <div className="flex items-center gap-2">
          {table && (
            <span data-testid="table-badge" className="rounded-full border border-[#1A1513] px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em]">
              Table {table}
            </span>
          )}
          <Link
            to="/orders"
            data-testid="my-orders-link"
            aria-label="My orders"
            className="grid size-11 place-items-center rounded-full text-[#1A1513] transition-colors duration-200 hover:bg-[#EDE0D4]"
          >
            <ReceiptText className="size-5" />
          </Link>
          {onCart && (
            <button
              type="button"
              onClick={onCart}
              data-testid="header-cart-button"
              aria-label="Open cart"
              className="relative grid size-11 place-items-center rounded-full bg-[#1A1513] text-[#F5EFEB] transition-transform duration-200 active:scale-95"
            >
              <ShoppingBag className="size-5" />
              {count > 0 && (
                <span data-testid="cart-count-badge" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-[#C85A32] px-1 text-[11px] font-bold text-white">
                  {count}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
