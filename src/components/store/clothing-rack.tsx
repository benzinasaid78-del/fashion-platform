"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { silhouettePath } from "./art";
import { Price } from "./product-card";

/**
 * Interactive clothing rack: real products hang from hangers on a horizontal rail.
 * Touch friendly (swipe the rail, tap a garment). Nothing depends on hover.
 * Garments look best with transparent photos (the admin's "Ajustar foto automáticamente" produces them).
 */
export function ClothingRack({ title, products, base }: { title: string; products: Product[]; base: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [swing, setSwing] = useState(0); // changes on every selection so the sway animation plays again
  const scroller = useRef<HTMLDivElement>(null);
  const current = products.find((p) => p.id === selected) ?? null;

  function pick(p: Product, el: HTMLElement) {
    setSelected(p.id);
    setSwing((n) => n + 1);
    el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
  const scrollBy = (dir: number) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.7, behavior: "smooth" });

  return (
    <section className="mx-auto mt-16 max-w-none px-0 lg:px-8 xl:px-12" aria-label={title}>
      <div className="mb-6 flex items-end justify-between px-4 lg:px-0">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted">Selección</p>
          <h2 className="mt-2 font-display text-4xl">{title}</h2>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Anterior" className="lux-link grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-ink hover:text-paper">←</button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Siguiente" className="lux-link grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-ink hover:text-paper">→</button>
        </div>
      </div>

      <div ref={scroller} className="rack-scroll overflow-x-auto overflow-y-hidden pb-14 -mb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-proximity">
        <div className="relative flex w-max min-w-full justify-center gap-1 px-6 sm:gap-3">
          <div className="rack-rail pointer-events-none absolute inset-x-0 top-[16px] h-[6px] rounded-full" aria-hidden />
          {products.map((p) => {
            const on = p.id === selected;
            const src = p.images[0];
            const zoom = p.imageZoom?.[src] ?? 1;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                aria-label={p.name}
                onClick={(e) => pick(p, e.currentTarget)}
                className={`group relative block w-[46vw] max-w-[210px] shrink-0 snap-center pt-[6px] text-left outline-none sm:w-[210px] lg:w-[240px] ${selected && !on ? "opacity-70" : ""} transition-opacity duration-500`}
              >
                <div key={on ? `s${swing}` : "idle"} className={`rack-hang ${on ? "rack-sway" : ""}`}>
                  <svg viewBox="0 0 120 52" className={`relative z-0 mx-auto block w-[70%] transition-colors duration-500 ${on ? "text-ink" : "text-[#9d978d]"}`} aria-hidden>
                    <path d="M60 30V19a5.5 5.5 0 1 1 5.5-5.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <path d="M60 30 10 42q-4 1.5 0 3h100q4-1.5 0-3z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" fill="none" />
                  </svg>
                  <div className={`relative z-10 -mt-[22px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${on ? "scale-[1.06]" : "group-active:scale-[1.02]"}`} style={{ transformOrigin: "50% 0" }}>
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt=""
                        draggable={false}
                        loading="lazy"
                        decoding="async"
                        className={`aspect-[3/4] w-full select-none object-contain object-top mix-blend-multiply transition-[filter] duration-700 ${on ? "[filter:drop-shadow(0_22px_18px_rgba(0,0,0,0.2))]" : "[filter:drop-shadow(0_12px_12px_rgba(0,0,0,0.12))]"}`}
                        style={zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: "50% 0" } : undefined}
                      />
                    ) : (
                      <svg viewBox="0 0 200 270" className="aspect-[3/4] w-full" aria-hidden>
                        <path d={silhouettePath(p.silhouette)} fill={p.colors[0]?.hex ?? "#cbb99c"} stroke="#00000022" />
                      </svg>
                    )}
                  </div>
                </div>
                <span className={`mx-auto mt-1 block h-[3px] rounded-full bg-ink transition-all duration-500 ${on ? "w-10 opacity-100" : "w-0 opacity-0"}`} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto min-h-[150px] max-w-xl px-6 text-center" aria-live="polite">
        {current ? (
          <div key={current.id} className="rack-info flex flex-col items-center">
            {current.brand && <p className="text-xs uppercase tracking-[0.25em] text-muted">{current.brand}</p>}
            <h3 className="mt-2 font-display text-3xl">{current.name}</h3>
            <Price product={current} className="mt-2 justify-center text-lg" />
            <Link href={`${base}/product/${current.slug}`} className="lux-link mt-6 inline-block bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">Ver producto</Link>
          </div>
        ) : (
          <p className="pt-6 text-sm text-muted">Toca una prenda para verla de cerca</p>
        )}
      </div>
    </section>
  );
}
