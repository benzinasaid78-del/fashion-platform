"use client";
// Interactive clothing rack: real products hang from a rail; tap one to see its name, price and a link
// to the normal product page. Touch first (no hover needed), and the rail scrolls sideways on small screens.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { totalStock } from "@/lib/utils";
import { shapes } from "./art";
import { Price } from "./product-card";

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Wooden-look hanger: hook on top, shoulders below. Drawn over the top of the garment. */
function Hanger() {
  return (
    <svg viewBox="0 0 120 56" aria-hidden className="pointer-events-none absolute left-1/2 top-0 z-10 w-[62%] -translate-x-1/2 text-ink/70">
      <path d="M60 17V10.5a4.6 4.6 0 1 0-4.6-4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 17 9 43.5q-4 3 1 3.5h100q5-.5 1-3.5z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The garment itself. A transparent PNG/WebP (what the product editor produces with "Ajustar la foto")
 * hangs cleanly; a photo with a plain white background still blends into the light panel (multiply).
 * Without any photo, the store's own silhouette illustration is used.
 */
function Garment({ product, selected }: { product: Product; selected: boolean }) {
  const src = product.images[0];
  const zoom = src ? product.imageZoom?.[src] ?? 1 : 1;
  const shadow = selected ? "drop-shadow(0 22px 18px rgb(0 0 0 / 0.2))" : "drop-shadow(0 10px 9px rgb(0 0 0 / 0.12))";
  return (
    <span className="relative block aspect-[3/4] w-full">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          style={{ filter: shadow, transform: zoom !== 1 ? `scale(${zoom})` : undefined }}
          className={`h-full w-full select-none object-contain object-top mix-blend-multiply transition-[filter] duration-700 ${EASE}`}
        />
      ) : (
        <svg viewBox="0 0 200 270" aria-hidden className="h-full w-full" style={{ filter: shadow }}>
          <path d={shapes[product.silhouette]} fill={product.colors[0]?.hex ?? "#cbb99c"} stroke="#00000022" />
        </svg>
      )}
    </span>
  );
}

export function ClothingRack({ title, subtitle, products, base }: { title: string; subtitle: string; products: Product[]; base: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  const scroller = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLLIElement>());
  const selected = products.find((p) => p.id === activeId) ?? null;

  // which sides still have garments hidden off-screen (drives the soft edges and the desktop arrows)
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((old) => (old.left === left && old.right === right ? old : { left, right }));
  }, []);
  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure, products.length]);

  function select(id: string) {
    setActiveId(id);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // bring the chosen garment to the middle of the rail
    items.current.get(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", inline: "center", block: "nearest" });
  }

  function nudge(direction: 1 | -1) {
    const el = scroller.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.75, behavior: "smooth" });
  }

  const arrow = "absolute top-1/3 z-20 hidden h-11 w-11 items-center justify-center rounded-full border border-line bg-surface/90 text-lg shadow-sm hover:bg-ink hover:text-paper md:flex lux-link";

  return (
    <section aria-labelledby="rack-title" className="mt-20 bg-surface py-14 sm:py-16">
      <div className="px-6 text-center">
        <h2 id="rack-title" className="font-display text-4xl sm:text-5xl">{title}</h2>
        {subtitle && <p className="mx-auto mt-3 max-w-md text-muted">{subtitle}</p>}
      </div>

      <div className="relative mt-10">
        <div ref={scroller} className="rack-scroll snap-x snap-proximity overflow-x-auto overscroll-x-contain pb-6">
          <div className="relative mx-auto w-max">
            {/* the rail */}
            <div aria-hidden className="absolute inset-x-0 top-[5px] h-2 rounded-full bg-gradient-to-b from-[#cfcac1] via-[#f6f3ec] to-[#a39e94] shadow-[0_4px_7px_rgb(0_0_0/0.16)]" />
            <ul className="flex gap-3 px-8 sm:gap-5 lg:gap-8">
              {products.map((p) => {
                const on = p.id === activeId;
                const dim = activeId !== null && !on;
                return (
                  <li
                    key={p.id}
                    ref={(el) => {
                      if (el) items.current.set(p.id, el);
                      else items.current.delete(p.id);
                    }}
                    className="w-[44vw] max-w-[190px] shrink-0 snap-center sm:w-[190px] lg:w-[220px] xl:w-[240px]"
                  >
                    <button type="button" onClick={() => select(p.id)} aria-pressed={on} aria-label={p.name} className="block w-full cursor-pointer text-left">
                      {/* swings once from the hook when picked; the inner layer lifts and grows */}
                      <span className={`rack-hang block ${on ? "rack-swing" : ""}`}>
                        <span className={`relative block origin-top transition-[transform,opacity] duration-700 ${EASE} ${on ? "-translate-y-1.5 scale-[1.06]" : dim ? "opacity-60" : "opacity-100"}`}>
                          <Hanger />
                          <span className="block pt-[19%]">
                            <Garment product={p} selected={on} />
                          </span>
                        </span>
                      </span>
                      <span aria-hidden className={`mx-auto mt-2 block h-px w-10 origin-center bg-ink transition-transform duration-700 ${EASE} ${on ? "scale-x-100" : "scale-x-0"}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-surface to-transparent transition-opacity duration-300 ${edge.left ? "opacity-100" : "opacity-0"}`} />
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface to-transparent transition-opacity duration-300 ${edge.right ? "opacity-100" : "opacity-0"}`} />
        {edge.left && <button type="button" aria-label="Anteriores" onClick={() => nudge(-1)} className={`${arrow} left-3`}>‹</button>}
        {edge.right && <button type="button" aria-label="Siguientes" onClick={() => nudge(1)} className={`${arrow} right-3`}>›</button>}
      </div>

      {/* fixed height, so the page does not jump when a garment is picked */}
      <div aria-live="polite" className="mx-auto mt-4 flex min-h-[170px] max-w-xl flex-col items-center px-6 text-center">
        {selected ? (
          <div key={selected.id} className="rack-info flex flex-col items-center">
            <p className="font-display text-3xl">{selected.name}</p>
            <Price product={selected} className="mt-2 justify-center text-lg" />
            {totalStock(selected) === 0 && <p className="mt-1 text-xs uppercase tracking-widest text-muted">Agotado</p>}
            <Link href={`${base}/product/${selected.slug}`} className="lux-link mt-6 inline-block bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">
              Ver producto
            </Link>
          </div>
        ) : (
          <p className="pt-6 text-xs uppercase tracking-[0.25em] text-muted">Elige una prenda</p>
        )}
      </div>
    </section>
  );
}
