import { useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { money } from "@/lib/format";
import { imageUrl, type MenuItemInput, type Variant } from "@/lib/types";

interface Props {
  item: MenuItemInput;
  active?: boolean;
  onAdd?: (variant: Variant, option: string) => void;
  imageSrc?: string;
  testId?: string;
}

const SPRING = { stiffness: 300, damping: 20 };

// One menu item as a tilting 3D card with the cut-out floating off the card on the Z axis.
export default function ItemCard3D({ item, active = true, onAdd, imageSrc, testId = "menu-card" }: Props) {
  const [variantIdx, setVariantIdx] = useState(0);
  const [option, setOption] = useState(item.options[0] ?? "");
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [11, -11]), SPRING);
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-13, 13]), SPRING);

  const variant = item.variants[Math.min(variantIdx, Math.max(0, item.variants.length - 1))];
  const opt = item.options.includes(option) ? option : (item.options[0] ?? "");
  const src = imageSrc ?? imageUrl(item.image_id);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.div
      data-testid={testId}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
      className="relative w-[292px] select-none rounded-[30px] border border-[#E6DDD6] bg-white p-4 pb-5 shadow-[0_30px_60px_-20px_rgba(26,21,19,0.28)] sm:w-[330px]"
    >
      {/* stage */}
      <div
        className="relative h-[240px] rounded-[24px] bg-[radial-gradient(circle_at_50%_38%,#FFF9F4_0%,#F2E5D9_62%,#E9D8C8_100%)] sm:h-[262px]"
        style={{ transformStyle: "preserve-3d" }}
      >
        <span className="absolute right-4 top-3 font-heading text-[64px] font-bold leading-none text-[#1A1513]/[0.05]">
          {item.name.slice(0, 1)}
        </span>
        {item.tag && (
          <span
            data-testid={`${testId}-tag`}
            className="absolute left-3 top-3 rounded-full bg-[#1A1513] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5EFEB]"
            style={{ transform: "translateZ(30px)" }}
          >
            {item.tag}
          </span>
        )}
        <div className="absolute bottom-5 left-1/2 h-5 w-[52%] rounded-[50%] bg-[#1A1513] blur-md animate-float-shadow" />
        <div className="absolute inset-0 flex items-center justify-center p-4" style={{ transformStyle: "preserve-3d" }}>
          {src ? (
            <img
              src={src}
              alt={item.name}
              draggable={false}
              data-testid={`${testId}-image`}
              className="max-h-[210px] max-w-[88%] object-contain drop-shadow-[0_22px_18px_rgba(26,21,19,0.28)] animate-float sm:max-h-[232px]"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-sm text-[#635853]">
              <Sparkles className="size-6" /> Add a photo
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 px-1" style={{ transform: "translateZ(24px)" }}>
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C85A32]">{item.category || "Category"}</p>
        <h3 data-testid={`${testId}-name`} className="mt-1 font-heading text-[22px] font-bold leading-tight text-[#1A1513]">
          {item.name || "Item name"}
        </h3>
        {item.description && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#5C524C]">{item.description}</p>}

        {item.variants.length > 1 && (
          <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Size">
            {item.variants.map((v, i) => (
              <button
                key={v.label + i}
                type="button"
                data-testid={`${testId}-variant-${v.label.toLowerCase().replace(/\W+/g, "-")}`}
                onClick={() => setVariantIdx(i)}
                className={cn(
                  "min-h-[40px] flex-1 rounded-xl border px-3 text-left transition-[background-color,border-color,color] duration-200",
                  i === variantIdx
                    ? "border-[#1A1513] bg-[#1A1513] text-[#F5EFEB]"
                    : "border-[#E3D5CA] bg-[#FAF7F5] text-[#1A1513] hover:border-[#D4A373]",
                )}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-[0.15em] opacity-80">{v.label}</span>
                <span className="font-mono text-sm font-semibold">{money(v.price)}</span>
              </button>
            ))}
          </div>
        )}

        {item.options.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#635853]">
              {item.option_label || "Choose one"}
            </p>
            <div className="flex flex-wrap gap-2">
              {item.options.map((o) => (
                <button
                  key={o}
                  type="button"
                  data-testid={`${testId}-option-${o.toLowerCase().replace(/\W+/g, "-")}`}
                  onClick={() => setOption(o)}
                  className={cn(
                    "min-h-[36px] rounded-full border px-3 text-xs font-medium transition-[background-color,border-color,color] duration-200",
                    o === opt ? "border-[#C85A32] bg-[#C85A32] text-white" : "border-[#E3D5CA] bg-white text-[#1A1513] hover:border-[#C85A32]",
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#635853]">{variant?.label ?? "Regular"}</p>
            <p data-testid={`${testId}-price`} className="font-heading text-2xl font-bold text-[#C85A32]">
              {money(variant?.price ?? 0)}
            </p>
          </div>
          <Button
            type="button"
            data-testid={`${testId}-add-to-cart-button`}
            disabled={!onAdd || !variant}
            onClick={() => variant && onAdd?.(variant, opt)}
            className="h-12 rounded-full bg-[#1A1513] px-5 text-[#F5EFEB] shadow-[0_10px_24px_-8px_rgba(26,21,19,0.6)] transition-[transform,background-color] duration-200 hover:bg-[#C85A32] active:scale-95"
          >
            <Plus className="size-4" /> Add to cart
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
