import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ItemCard3D from "@/components/ItemCard3D";
import { cn } from "@/lib/utils";
import { imageUrl, type MenuItem, type Variant } from "@/lib/types";

interface Props {
  items: MenuItem[];
  onAdd: (item: MenuItem, variant: Variant, option: string) => void;
}

const EASE = [0.32, 0.72, 0, 1] as const;

// Coverflow-style 3D slide menu: one item per slide, swipe/drag/arrow keys to move.
export default function Menu3DCarousel({ items, onAdd }: Props) {
  const [active, setActive] = useState(0);
  const idx = Math.min(active, Math.max(0, items.length - 1));
  const go = (d: number) => setActive(Math.max(0, Math.min(items.length - 1, idx + d)));

  return (
    <div data-testid="menu-carousel">
      <motion.div
        tabIndex={0}
        aria-label="Menu slides. Use arrow keys to move."
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        onDragEnd={(_, info) => {
          if (info.offset.x < -50 || info.velocity.x < -400) go(1);
          else if (info.offset.x > 50 || info.velocity.x > 400) go(-1);
        }}
        className="relative flex h-[590px] touch-pan-y items-center justify-center outline-none sm:h-[620px]"
        style={{ perspective: 1300 }}
      >
        {items.map((it, i) => {
          const off = i - idx;
          const abs = Math.abs(off);
          if (abs > 2) return null;
          return (
            <motion.div
              key={it.id}
              className={cn("absolute", off !== 0 && "cursor-pointer")}
              initial={false}
              animate={{
                x: `${off * 60}%`,
                rotateY: off * -34,
                scale: 1 - abs * 0.14,
                z: -abs * 160,
                opacity: abs > 1 ? 0 : off === 0 ? 1 : 0.5,
                filter: off === 0 ? "blur(0px)" : "blur(1.5px)",
              }}
              transition={{ duration: 0.45, ease: EASE }}
              style={{ zIndex: 10 - abs, transformStyle: "preserve-3d" }}
              onClick={() => off !== 0 && setActive(i)}
              data-testid={off === 0 ? "carousel-active-slide" : undefined}
            >
              <div className={off !== 0 ? "pointer-events-none" : undefined}>
                <ItemCard3D
                  item={it}
                  active={off === 0}
                  testId={`menu-card-${it.id}`}
                  onAdd={(v, o) => onAdd(it, v, o)}
                />
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-2">
        <button
          type="button"
          aria-label="Previous item"
          data-testid="carousel-prev-button"
          onClick={() => go(-1)}
          disabled={idx === 0}
          className="grid size-11 place-items-center rounded-full border border-[#E3D5CA] bg-white text-[#1A1513] transition-[transform,opacity] duration-200 hover:-translate-x-0.5 disabled:opacity-30"
        >
          <ChevronLeft className="size-5" />
        </button>
        <div className="flex items-center gap-1.5" data-testid="carousel-dots">
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              aria-label={`Go to ${it.name}`}
              onClick={() => setActive(i)}
              className={cn(
                "h-2 rounded-full transition-[width,background-color] duration-300",
                i === idx ? "w-6 bg-[#C85A32]" : "w-2 bg-[#D8C7B8] hover:bg-[#D4A373]",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Next item"
          data-testid="carousel-next-button"
          onClick={() => go(1)}
          disabled={idx >= items.length - 1}
          className="grid size-11 place-items-center rounded-full border border-[#E3D5CA] bg-white text-[#1A1513] transition-[transform,opacity] duration-200 hover:translate-x-0.5 disabled:opacity-30"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <p className="mt-2 text-center font-mono text-xs text-[#635853]" data-testid="carousel-counter">
        {String(idx + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
      </p>

      {/* quick-jump strip */}
      <div className="no-scrollbar mt-6 flex gap-3 overflow-x-auto px-1 pb-2">
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            data-testid={`carousel-thumb-${it.id}`}
            onClick={() => setActive(i)}
            className={cn(
              "flex w-[92px] shrink-0 flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5",
              i === idx ? "border-[#C85A32] bg-white" : "border-transparent bg-[#EDE0D4]/60",
            )}
          >
            <img src={imageUrl(it.image_id)} alt="" className="h-14 w-full object-contain" draggable={false} />
            <span className="line-clamp-2 text-[10px] font-medium leading-tight text-[#1A1513]">{it.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
