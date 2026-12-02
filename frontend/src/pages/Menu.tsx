import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Lock } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import Menu3DCarousel from "@/components/Menu3DCarousel";
import CartSheet from "@/components/CartSheet";
import { apiGet } from "@/lib/api";
import { cart, cartCount, cartTotal, useCart } from "@/lib/cart";
import { money, tableFromStorage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/lib/types";

export default function MenuPage() {
  const [params] = useSearchParams();
  const table = params.get("table") ?? tableFromStorage();
  useEffect(() => {
    const t = params.get("table");
    if (t) sessionStorage.setItem("cc-table", t);
  }, [params]);

  const menuQ = useQuery({ queryKey: ["menu"], queryFn: () => apiGet<MenuItem[]>("/menu") });
  const items = menuQ.isError ? [] : (menuQ.data ?? []);
  const categories = [...new Set(items.map((i) => i.category))];
  const [cat, setCat] = useState("");
  const activeCat = categories.includes(cat) ? cat : (categories[0] ?? "");
  const catItems = items.filter((i) => i.category === activeCat);

  const [cartOpen, setCartOpen] = useState(false);
  const lines = useCart();
  const count = cartCount(lines);

  return (
    <div className="grain relative min-h-screen overflow-x-hidden bg-[#F5EFEB] text-[#1A1513]">
      <SiteHeader table={table} onCart={() => setCartOpen(true)} />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-32 sm:px-6">
        <section className="grid gap-6 pt-8 md:grid-cols-[1.1fr_1fr] md:items-end md:pt-14">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#C85A32]">Coffee · Loaded Fries · Combos</p>
            <h1 className="mt-3 font-heading text-[52px] font-bold leading-[0.95] tracking-tight sm:text-7xl" data-testid="hero-title">
              Crave Club
            </h1>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-[#635853] md:justify-self-end md:text-right">
            Swipe through the menu in 3D, add to cart and pay at the counter. Your order goes straight to the kitchen.
          </p>
        </section>

        <nav className="no-scrollbar sticky top-16 z-30 -mx-4 mt-8 flex gap-2 overflow-x-auto bg-[#F5EFEB]/85 px-4 py-3 backdrop-blur-md sm:mx-0 sm:px-0" aria-label="Categories">
          {menuQ.isPending &&
            [0, 1, 2, 3].map((i) => <span key={i} className="h-10 w-28 shrink-0 animate-pulse rounded-full bg-[#EDE0D4]" />)}
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              data-testid={`category-tab-${c.toLowerCase().replace(/\W+/g, "-")}`}
              onClick={() => setCat(c)}
              className={cn(
                "relative min-h-[40px] shrink-0 rounded-full px-5 text-xs font-semibold uppercase tracking-wider transition-colors duration-200",
                c === activeCat ? "text-[#F5EFEB]" : "bg-[#EDE0D4] text-[#1A1513] hover:bg-[#E3D5CA]",
              )}
            >
              {c === activeCat && (
                <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-[#1A1513]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
              )}
              <span className="relative">{c}</span>
            </button>
          ))}
        </nav>

        {activeCat && (
          <div className="mt-6 flex items-baseline justify-between gap-4">
            <span className="font-mono text-xs text-[#635853]">{catItems.length} items</span>
            <h2 className="text-right text-lg font-light uppercase tracking-[0.45em] sm:text-2xl" data-testid="category-title">
              {activeCat}
            </h2>
          </div>
        )}

        <section className="mt-2">
          {menuQ.isPending && <div className="mx-auto mt-10 h-[520px] w-[300px] animate-pulse rounded-[30px] bg-white/70" />}
          {menuQ.isError && (
            <p className="mt-16 text-center text-[#635853]" data-testid="menu-error">
              The menu couldn't load right now. Please refresh in a moment.
            </p>
          )}
          {catItems.length > 0 && (
            <Menu3DCarousel
              key={activeCat}
              items={catItems}
              onAdd={(item, variant, option) => {
                cart.add({ item_id: item.id, name: item.name, variant: variant.label, option, price: variant.price, image_id: item.image_id });
                toast.success(`${item.name} added`, { description: `${variant.label}${option ? " · " + option : ""} · ${money(variant.price)}` });
              }}
            />
          )}
        </section>

        <footer className="mt-16 flex flex-col items-center gap-3 border-t border-[#E3D5CA] pt-8 text-center" data-testid="site-footer">
          <p className="font-heading text-xl font-bold">Crave Club</p>
          <p className="text-xs text-[#635853]">Scan · Order · Pay at counter</p>
          <Link
            to="/owner"
            data-testid="footer-owner-link"
            className="mt-1 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#1A1513] px-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#1A1513] transition-[background-color,color] duration-200 hover:bg-[#1A1513] hover:text-[#F5EFEB]"
          >
            <Lock className="size-3.5" /> Owner dashboard
          </Link>
          <p className="text-[11px] text-[#9C8F85]">Password protected · staff only</p>
        </footer>
      </main>

      {count > 0 && (
        <motion.button
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          type="button"
          onClick={() => setCartOpen(true)}
          data-testid="floating-cart-bar"
          className="fixed inset-x-4 bottom-4 z-40 mx-auto flex h-14 max-w-md items-center justify-between rounded-full bg-[#1A1513] px-6 text-[#F5EFEB] shadow-[0_20px_40px_-12px_rgba(26,21,19,0.6)]"
        >
          <span className="text-sm">
            <span className="font-semibold">{count} item{count > 1 ? "s" : ""}</span> · {money(cartTotal(lines))}
          </span>
          <span className="flex items-center gap-2 text-sm font-semibold text-[#E0A96D]">
            View cart <ArrowRight className="size-4" />
          </span>
        </motion.button>
      )}

      <CartSheet open={cartOpen} onOpenChange={setCartOpen} table={table} />
    </div>
  );
}
