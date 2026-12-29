"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type UIEvent } from "react";
import { createPortal } from "react-dom";
import type { Product, RackRods } from "@/lib/types";
import { rodLayout } from "@/lib/rod";
import { photoShape, softMask, type PhotoShape } from "@/lib/hanger";
import { finalPrice, money, RACK_HOOK_DEFAULT, RACK_SHADOW_DEFAULT, RACK_SLEEVE_DEFAULT, RACK_WIRE_DEFAULT } from "@/lib/utils";
import { silhouettePath } from "./art";
import { Price } from "./product-card";
import { MountLayer } from "./mount-3d";

/** One wall with its rod and the garments hanging from it (a row of the rack). It scrolls on its own when the garments do not fit. */
// Mount artwork geometry, in rod half-thicknesses (hh): saddle width, top-slice and end-cap heights, and where the saddle's top sits relative to the rod's centre line
const MOUNT_W = 4;
const MOUNT_TOP_H = 1.404;
const MOUNT_END_H = 0.323;
const MOUNT_Y0 = -0.2;

function Rail({ list, first, selected, swing, photos, sizes, lifts, rods, hook, wire, sleeve, parts, shadowOf, onPick }: {
  list: Product[]; first?: { current: HTMLDivElement | null }; selected: string | null; swing: number; photos: Record<string, string>; sizes: Record<string, number>; lifts: Record<string, number>;
  rods?: RackRods; hook: number; /** tenths of the rod's half-thickness: visible black wire below the sleeve */ wire: number; /** same unit: length of the metal sleeve */ sleeve: number; parts: Record<string, { y?: number; len?: number; wire?: number }>; shadowOf: (hung: boolean, on: boolean) => string; onPick: (p: Product, centreIt: () => void) => void;
}) {
  const layout = rodLayout(rods);
  const [active, setActive] = useState(0); // the garment nearest to the centre (for the dots)
  const scroller = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  // where each hanger's neck starts in its photo (fraction of the photo's height), so that all of them hang at the same height under the rod
  // photos that have finished loading: the sleeve and the price only appear with their garment, and the row keeps its height while the photos arrive (slow connections)
  const [ready, setReady] = useState<Record<string, boolean>>({});
  // true once the 3D mounts are drawn by the shared WebGL layer; until then (or if it fails) the flat images below are shown
  const [m3d, setM3d] = useState(false);
  const [necks, setNecks] = useState<Record<string, PhotoShape>>({});
  useEffect(() => {
    let live = true;
    for (const p of list) {
      const src = photos[p.id] || p.images[0];
      if (!src || !photos[p.id] || p.images.includes(photos[p.id])) continue;
      photoShape(src).then((v) => { if (live && v !== null) setNecks((n) => (n[src] === v ? n : { ...n, [src]: v })); });
    }
    return () => { live = false; };
  }, [list, photos]);
  useEffect(() => { if (first) first.current = scroller.current; }, [first]);
  // keep the dots in step with the scrolling
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let dist = Infinity;
      items.current!.forEach((it, i) => {
        if (!it) return;
        const d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - mid);
        if (d < dist) (dist = d), (best = i);
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [list.length]);

  // Wind: while the rail moves, every garment swings from its hanger like a pendulum and settles back on its own.
  // Each garment has a slightly different spring, so they never move in perfect step. Runs outside React (no re-renders).
  useEffect(() => {
    const el = scroller.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = el.scrollLeft;
    let vel = 0; // smoothed scroll speed, in pixels per frame
    const st: { a: number; w: number }[] = []; // angle and angular speed of each garment
    const frame = () => {
      const x = el.scrollLeft;
      vel = vel * 0.75 + (x - last) * 0.25;
      last = x;
      let moving = Math.abs(vel) > 0.05;
      items.current!.forEach((it, i) => {
        const hang = it?.firstElementChild as HTMLElement | null;
        if (!hang) return;
        const s = (st[i] ??= { a: 0, w: 0 });
        // the garment lags behind the rail: it leans against the direction of travel
        const target = Math.max(-8, Math.min(8, -vel * 0.4));
        const k = 0.07 + (i % 4) * 0.012;
        const damp = 0.9 - (i % 3) * 0.015;
        s.w = (s.w + (target - s.a) * k) * damp;
        s.a += s.w;
        if (Math.abs(s.a) < 0.02 && Math.abs(s.w) < 0.02) {
          s.a = s.w = 0;
          hang.style.transform = "";
        } else {
          moving = true;
          hang.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
        }
      });
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    el.addEventListener("scroll", kick, { passive: true });
    return () => {
      el.removeEventListener("scroll", kick);
      if (raf) cancelAnimationFrame(raf);
      items.current!.forEach((it) => ((it?.firstElementChild as HTMLElement | null)?.style.removeProperty("transform")));
    };
  }, [list.length]);

  // The rod sags in the middle: each garment rides down and up along it as the rail scrolls. u = where the garment is across the screen (0 to 1);
  // the rod's centre line is f(u) = edge + s·(1 − (2u − 1)²) of the width, with s = 4.40% (phone) or 3.92% (computer).
  useEffect(() => {
    const sc = scroller.current;
    const wrap = sc?.parentElement;
    if (!sc || !wrap) return;
    let raf = 0;
    const ride = () => {
      raf = 0;
      const wr = wrap.getBoundingClientRect();
      if (!wr.width) return;
      const s = Number(wrap.dataset[window.matchMedia("(min-width: 1024px)").matches ? "sagD" : "sagM"]) || 0;
      items.current!.forEach((it) => {
        if (!it) return;
        const r = it.getBoundingClientRect();
        const u = Math.min(1, Math.max(0, (r.left + r.width / 2 - wr.left) / wr.width));
        const k = 2 * u - 1;
        it.style.transform = `translateY(${(s * (1 - k * k) * wr.width).toFixed(1)}px)`;
        // the mount's saddle follows the rod's slope
        it.style.setProperty("--rot", `${Math.max(-14, Math.min(14, (Math.atan(-4 * s * k) * 180) / Math.PI)).toFixed(1)}deg`);
      });
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(ride);
    };
    ride();
    sc.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      sc.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      if (raf) cancelAnimationFrame(raf);
      items.current!.forEach((it) => { it?.style.removeProperty("transform"); });
    };
  }, [list.length]);

  const centre = (i: number) => items.current![i]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });


  return (
    <>
      {/* The rod is a photo of a curved chrome rod on a white background (public/rack/rod.webp for phone and tablet, rod-wide.webp from 1024px). The white is multiplied away, so the rod sits straight on the page.
          The rod sags in the middle (a parabola), so each garment slides down and up along it as the rail scrolls (see "ride" in Rail). The spacer's padding is in % of the width, the same way the picture scales:
          phone: rod centre at 38.13% of the width at the edges and 42.53% in the middle; computer: 16.49% and 20.41%; each picture is lifted (translate) by 29% / 12.5% of the width to cut the empty white above the rod, so the spacer is 9.13% / 3.99%. The +16px is cancelled by the -16px of each hanging garment. */}
      <div style={{ containerType: "inline-size", ...layout.vars }} data-sag-m={layout.sagM} data-sag-d={layout.sagD} className="relative left-1/2 mb-4 w-screen max-w-none -translate-x-1/2 overflow-clip bg-surface">
        <picture>
          <source media="(min-width: 1024px)" srcSet={layout.desktopUrl} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={layout.mobileUrl} alt="" aria-hidden draggable={false} className="pointer-events-none absolute left-0 top-0 h-auto w-full select-none [translate:0_var(--tm)] mix-blend-multiply lg:[translate:0_var(--td)]" />
        </picture>
        <div aria-hidden className="pt-[calc(var(--sm)+16px)] lg:pt-[calc(var(--sd)+16px)]" />
        <div ref={scroller} data-rail-scroller="" className="relative z-10 mx-4 -mt-24 overflow-x-auto overflow-y-hidden pb-14 pt-24 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-proximity sm:mx-10 lg:mx-0 [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] lg:[-webkit-mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
          {/* items-start: a <button> centres its content vertically, so stretched buttons would push shorter garments down and break the wire/rod alignment */}
          <div className="flex w-max min-w-full items-start justify-center lg:px-[2vw]">
            {list.map((p, i) => {
              const on = p.id === selected;
              // the owner can give the rack its own photo (for example a side view) that is not one of the product photos
              const src = photos[p.id] || p.images[0];
              // a photo made for the rack already shows its own hanger; a normal product photo gets a drawn one
              const hung = !!photos[p.id] && !p.images.includes(photos[p.id]);
              const zoom = p.imageZoom?.[src] ?? 1;
              // size chosen by the owner in Ajustes (100 = normal). Width-based, so the row makes room for it; centred on the hanger.
              const size = Math.min(250, Math.max(50, Number(sizes[p.id]) || 100));
              // a photo with its own hanger hangs from the rod: its wire starts exactly at the rod's centre line (the -16px cancels the spacer's gap) and the hook head is drawn over the rod.
              // The owner can fine-tune the height per garment.
              const found = hung && src ? necks[src] : undefined;
              const neck = found?.neck;
              const loaded = !!(src && ready[src]);
              // this garment's own metal-sleeve settings (they override the global ones), all in rod half-thicknesses (tenths)
              const part = parts[p.id] ?? {};
              const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
              const sleeveI = num(part.len, 10, 80, sleeve);
              const wireI = num(part.wire, 0, 80, wire);
              const shiftI = num(part.y, -40, 40, 0) / 10;
              const sleeveEnd = Math.max(0.7 + sleeveI / 10, MOUNT_Y0 + MOUNT_TOP_H + MOUNT_END_H + 0.2); // below the rod's centre line (never shorter than the mount's fixed parts)
              const neckAt = sleeveEnd + wireI / 10;
              const lift = Math.min(60, Math.max(-60, Number(lifts[p.id]) || 0));
              const pill = (
                <span className={`absolute left-1/2 ${hung ? "top-[26px] ml-3 sm:top-[34px]" : "top-[58px] ml-1 sm:top-[70px] sm:ml-2"} z-30 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold sm:px-3.5 sm:py-1.5 sm:text-[14px] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.3)] transition-colors duration-500 ${on ? "bg-ink text-paper" : "bg-white text-ink"}`}>
                      <span className="block">{money(finalPrice(p))}</span>
                    </span>
              );
              return (
                <button
                  key={p.id}
                  ref={(el) => { items.current![i] = el; }}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${p.name}, ${money(finalPrice(p))}`}
                  onClick={() => onPick(p, () => centre(i))}
                  className={`group relative block w-[29vw] min-w-[104px] max-w-[190px] shrink-0 snap-center text-left outline-none transition-opacity duration-500 sm:w-[170px] lg:w-[18vw] lg:max-w-[340px] ${selected && !on ? "opacity-60" : ""}`}
                >
                  <div key={on ? `s${swing}` : "idle"} className={`rack-hang ${on ? "rack-sway" : ""}`} style={hung ? { transformOrigin: "50% 0", marginTop: `calc(-16px + ${lift}px)` } : undefined}>
                    {!hung && <svg viewBox="0 0 100 112" className="relative z-10 mx-auto block h-[84px] w-auto sm:h-[100px]" aria-hidden>
                      <path d="M50 90V30c0-9 9-9 9-3" stroke="#9b9b9b" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                      <path d="M50 52 74 96" stroke="#b4b4b4" strokeWidth="1.3" strokeLinecap="round" fill="none" />
                      <rect x="44" y="84" width="12" height="26" rx="4" fill="url(#wood)" />
                      <defs>
                        <linearGradient id="wood" x1="0" x2="1">
                          <stop offset="0" stopColor="#8a6444" />
                          <stop offset=".6" stopColor="#5d3f29" />
                          <stop offset="1" stopColor="#4a3120" />
                        </linearGradient>
                      </defs>
                    </svg>}
                    {!hung && pill}
                    <div className={`relative z-20 [--hh:var(--hm)] lg:[--hh:var(--hd)] ${hung ? "mt-0" : "-mt-[10px]"} transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${on ? "-translate-y-1 scale-[1.04]" : ""}`} style={{ transformOrigin: "50% 0" }}>
                      {/* Hidden mount (no visible hook): the garment's wire is tucked into a slim satin-chrome sleeve that grips the underside of the rod, the same metal as the rod so it nearly disappears.
                          Item top = the rod's centre line; the sleeve starts a little below it and ends over the top of the hanger neck. A soft contact shadow darkens the rod's underside above it
                          and a second one falls on the hanger neck below it, so the hanger reads as hanging from the rod instead of floating. */}
                      {hung && src && loaded && (
                        <>
                          <div
                            aria-hidden
                            data-mount3d=""
                            className="pointer-events-none absolute z-10 -translate-x-1/2"
                            style={{
                              height: `calc(var(--hh) * ${(sleeveEnd - MOUNT_Y0).toFixed(3)})`,
                              // centred on the hanger's wire as it is in this photo (not on the photo's middle)
                              left: `${((100 - size) / 2 + size * (0.5 + ((found?.wireX ?? 0.5) - 0.5) * zoom)).toFixed(2)}%`,
                              top: `calc(var(--hh) * ${(MOUNT_Y0 + shiftI).toFixed(3)})`,
                              width: `calc(var(--hh) * ${MOUNT_W})`,
                              filter: m3d ? undefined : "drop-shadow(0 1px 1px rgba(0,0,0,0.35))",
                            }}
                          >
                            {/* 3D-rendered mount in three slices: the saddle (tilts with the rod), a stretchable sleeve body and the lower cap */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/rack/mount-top.webp" alt="" draggable={false} className={`${m3d ? "hidden" : "block"} w-full`} style={{ height: `calc(var(--hh) * ${MOUNT_TOP_H})`, transform: "rotate(var(--rot, 0deg))", transformOrigin: "50% 45%" }} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/rack/mount-mid.webp" alt="" draggable={false} className={`${m3d ? "hidden" : "block"} w-full`} style={{ height: `calc(var(--hh) * ${(sleeveEnd - MOUNT_Y0 - MOUNT_TOP_H - MOUNT_END_H + 0.02).toFixed(3)})`, marginTop: "calc(var(--hh) * -0.01)" }} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/rack/mount-end.webp" alt="" draggable={false} className={`${m3d ? "hidden" : "block"} w-full`} style={{ height: `calc(var(--hh) * ${MOUNT_END_H})`, marginTop: "calc(var(--hh) * -0.01)" }} />
                          </div>
                          {pill}
                        </>
                      )}
                      {src ? (
                        <div
                          className="relative [--hh:var(--hm)] lg:[--hh:var(--hd)]"
                          style={!loaded && hung ? { aspectRatio: "1 / 1.5" } : neck !== undefined ? { transform: `translateY(calc(var(--hh) * ${neckAt.toFixed(2)} - ${(neck * zoom * 100).toFixed(3)}%))` } : hung && hook ? { transform: `translateY(-${(hook * zoom).toFixed(2)}%)` } : undefined}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt=""
                          draggable={false}
                          loading={i < 5 ? "eager" : "lazy"}
                          decoding="async"
                          ref={(el) => { if (el?.complete && el.naturalWidth > 0 && !ready[src]) setReady((r) => ({ ...r, [src]: true })); }}
                          onLoad={() => setReady((r) => (r[src] ? r : { ...r, [src]: true }))}
                          className={`${hung ? "" : "aspect-[2/3]"} block max-w-none select-none object-contain object-top transition-[filter,opacity] duration-700 ${hung ? "" : "mix-blend-multiply"}`}
                          style={{ width: `${size}%`, marginLeft: `${(100 - size) / 2}%`, ...(found ? softMask(found.box) : {}), filter: shadowOf(hung, on), ...(hung && !loaded ? { opacity: 0 } : {}), ...(neck !== undefined ? { clipPath: `inset(max(0px, calc(${(neck * 100).toFixed(3)}% - var(--hh) * ${((neckAt - 1) / zoom).toFixed(3)})) 0 0 0)` } : hung && hook ? { clipPath: `inset(${hook}% 0 0 0)` } : {}), ...(zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: "50% 0" } : {}) }}
                        />
                        </div>
                      ) : (
                        <svg viewBox="0 0 200 270" className="mx-auto aspect-[3/4] w-[86%]" aria-hidden>
                          <path d={silhouettePath(p.silhouette)} fill={p.colors[0]?.hex ?? "#cbb99c"} stroke="#00000022" />
                        </svg>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <MountLayer onState={setM3d} refresh={selected} />
      </div>

      {list.length > 1 && (
        <div className="relative z-10 mx-auto mt-2 flex w-fit items-center gap-2.5 rounded-full bg-[#efedea] px-5 py-3" role="group" aria-label="Prendas">
          {list.map((p, i) => (
            <button key={p.id} type="button" onClick={() => centre(i)} aria-label={`Ir a ${p.name}`} className="grid h-5 place-items-center">
              <span className={`block h-2 rounded-full transition-all duration-500 ${i === active ? "w-8 bg-ink" : "w-2 bg-[#b9b7b3]"}`} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * Interactive clothing rack: a steel rod on two wall brackets, wire hangers with a walnut shoulder and a price tag.
 * Real products hang from it. Swipe the rail on a phone, tap a garment to see its whole photo.
 * Nothing depends on hover. Garments look best with transparent photos ("Ajustar la foto automáticamente").
 */
export function ClothingRack({ title, products, photos = {}, sizes = {}, lifts = {}, rods, hook, wire, sleeve, parts = {}, shadow, base }: { rods?: RackRods; hook?: number; wire?: number; sleeve?: number; parts?: Record<string, { y?: number; len?: number; wire?: number }>; title: string; products: Product[]; photos?: Record<string, string>; sizes?: Record<string, number>; lifts?: Record<string, number>; /** 0-100: how strong the garments' shadow on the wall is (100 = the original, heavy shadow) */ shadow?: number; base: string }) {
  const cut = Math.min(20, Math.max(0, typeof hook === "number" && Number.isFinite(hook) ? hook : RACK_HOOK_DEFAULT));
  const wireLen = Math.min(80, Math.max(0, typeof wire === "number" && Number.isFinite(wire) ? wire : RACK_WIRE_DEFAULT));
  const sleeveLen = Math.min(80, Math.max(10, typeof sleeve === "number" && Number.isFinite(sleeve) ? sleeve : RACK_SLEEVE_DEFAULT));
  const strength = Math.min(100, Math.max(0, typeof shadow === "number" && Number.isFinite(shadow) ? shadow : RACK_SHADOW_DEFAULT)) / 100;
  // the same four shadows as before; only their opacity follows the owner's setting (0 = no shadow at all)
  const wallShadow = (hung: boolean, on: boolean) => {
    if (strength === 0) return "none";
    const [x, y, blur, rgb, alpha]: [number, number, number, string, number] = hung ? (on ? [10, 18, 14, "55,40,25", 0.32] : [6, 11, 9, "55,40,25", 0.26]) : on ? [0, 22, 16, "0,0,0", 0.22] : [0, 12, 10, "0,0,0", 0.13];
    return `drop-shadow(${x}px ${y}px ${blur}px rgba(${rgb},${(alpha * strength).toFixed(3)}))`;
  };
  const [selected, setSelected] = useState<string | null>(null);
  const [swing, setSwing] = useState(0); // changes on every selection so the sway plays again
  const [shot, setShot] = useState(0); // which photo of the selected product is shown large
  const panel = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLDivElement | null>(null); // the swipeable photos of the open garment
  const section = useRef<HTMLElement>(null);
  // The large view is drawn outside the page-in wrapper: an ancestor with an animated transform turns "fixed" into "relative to that ancestor",
  // which pushed the panel far away from the screen. It goes into .store-root so the owner's brand colours still apply.
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => setHost(section.current?.closest(".store-root") ?? document.body), []);
  const current = products.find((p) => p.id === selected) ?? null;
  // every photo of a product, once each: the general ones first, then those of each colour; the side view made only for the rack is left out
  const gallery = (p: Product): string[] => {
    const side = photos[p.id];
    const all = [...p.images, ...Object.values(p.colorImages ?? {}).flat()];
    return [...new Set(all)].filter((u) => !!u && (u !== side || p.images.includes(u)));
  };
  const gal = current ? gallery(current) : [];

  // photos of the open garment: swipe (or use the arrows / thumbnails) to see them all, each one complete
  const go = (d: number) => {
    const el = slider.current;
    if (el) el.scrollBy({ left: d * el.clientWidth, behavior: "smooth" });
  };
  // opens already on the chosen photo (the carousel is rebuilt for every garment, so this runs once per opening)
  const mountSlider = (el: HTMLDivElement | null) => {
    slider.current = el;
    if (el && el.dataset.ready !== "1") {
      el.dataset.ready = "1";
      el.scrollLeft = shot * el.clientWidth;
    }
  };
  const onSlide = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    setShot((n) => (n === i ? n : i));
  };

  function pick(p: Product, centreIt: () => void) {
    setSelected(p.id);
    // the large view opens on the front photo: the first photo that is not the side view hanging on the rack
    const side = photos[p.id];
    const front = gallery(p).findIndex((u) => u !== side);
    setShot(front > 0 ? front : 0);
    setSwing((n) => n + 1);
    centreIt();
  }
  const close = () => setSelected(null);
  // Hint: a moment after opening, the photos slide a little towards the next one and come back (twice), so nobody has to guess that they swipe.
  // It stops as soon as the customer touches the photos, and it is skipped for people who asked for less motion.
  useEffect(() => {
    if (!selected) return;
    const el = slider.current;
    if (!el || el.children.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    const d = at < el.children.length - 1 ? -1 : 1; // towards the next photo, or the previous one when on the last
    const anims = Array.from(el.children).map((c) =>
      (c as HTMLElement).animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${d * 22}%)` }, { transform: "translateX(0)" }, { transform: `translateX(${d * 12}%)` }, { transform: "translateX(0)" }],
        { duration: 2300, delay: 800, easing: "ease-in-out" },
      ),
    );
    const stop = () => anims.forEach((a) => a.cancel());
    el.addEventListener("pointerdown", stop, { once: true });
    el.addEventListener("wheel", stop, { once: true });
    return () => {
      stop();
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("wheel", stop);
    };
  }, [selected]);
  // Escape closes the large view, and the page behind does not scroll while it is open
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") go(e.key === "ArrowRight" ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected]);
  const firstRail = useRef<HTMLDivElement | null>(null); // the scroller of the first row, moved by the header arrows (shown only when there is a single row)
  const step = (dir: number) => firstRail.current?.scrollBy({ left: dir * firstRail.current.clientWidth * 0.6, behavior: "smooth" });
  const rows: Product[][] = [products]; // one rod only: the garments scroll along it, a few at a time

  return (
    <section ref={section} className="mt-16 bg-surface py-12" aria-label={title}>
      <div className="mx-auto mb-4 flex max-w-6xl items-end justify-between px-4 lg:px-8">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted">Selección</p>
          <h2 className="mt-2 font-display text-4xl">{title}</h2>
          <span className="mt-3 block h-px w-14 bg-ink" />
        </div>
        <div className={`${rows.length > 1 ? "hidden" : "hidden md:flex"} gap-2`}>
          <button type="button" onClick={() => step(-1)} aria-label="Anterior" className="lux-link grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-ink hover:text-paper">←</button>
          <button type="button" onClick={() => step(1)} aria-label="Siguiente" className="lux-link grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-ink hover:text-paper">→</button>
        </div>
      </div>

      {rows.map((list, r) => (
        <div key={r} className={r > 0 ? "mt-8" : ""}>
          <Rail list={list} first={r === 0 ? firstRail : undefined} selected={selected} swing={swing} photos={photos} sizes={sizes} lifts={lifts} rods={rods} hook={cut} wire={wireLen} sleeve={sleeveLen} parts={parts} shadowOf={wallShadow} onPick={pick} />
        </div>
      ))}

      <p className="mx-auto mt-8 flex max-w-4xl items-center gap-4 px-4 pt-2 text-sm text-muted"><span className="h-px flex-1 bg-line" /><span>Toca una prenda para verla completa</span><span className="h-px flex-1 bg-line" /></p>

      {current && host && createPortal(
        // the whole garment, alone, over the blurred page; a tap anywhere outside the buttons closes it
        <div ref={panel} role="dialog" aria-modal="true" aria-label={current.name} onClick={close} className="rack-fade fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-paper/40 px-6 backdrop-blur-md">
          <div key={current.id} className="rack-info flex max-h-full w-full max-w-md flex-col items-center py-8 text-center">
            {gal.length > 0 ? (
              <div className="relative w-full">
                <div ref={mountSlider} onScroll={onSlide} aria-roledescription="carousel" aria-label={current.name} className="-mb-4 flex w-full snap-x snap-mandatory overflow-x-auto pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {gal.map((src, i) => (
                    <div key={src} className="flex w-full shrink-0 snap-center snap-always items-center justify-center" aria-label={`Foto ${i + 1} de ${gal.length}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <span className="inline-flex max-w-full [filter:drop-shadow(0_24px_22px_rgba(0,0,0,0.2))]">
                        <SoftPhoto src={src} alt={i === 0 ? current.name : ""} zoom={current.imageZoom?.[src]} />
                      </span>
                    </div>
                  ))}
                </div>
                {gal.length > 1 && (
                  <>
                    <button type="button" aria-label="Foto anterior" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-0 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-lg shadow sm:grid">←</button>
                    <button type="button" aria-label="Foto siguiente" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-0 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-lg shadow sm:grid">→</button>
                  </>
                )}
              </div>
            ) : (
              <svg viewBox="0 0 200 270" className="max-h-[56vh] w-56" role="img" aria-label={current.name}>
                <path d={silhouettePath(current.silhouette)} fill={current.colors[0]?.hex ?? "#cbb99c"} stroke="#00000022" />
              </svg>
            )}
            <h3 className="mt-5 font-display text-2xl">{current.name}</h3>
            <Price product={current} className="mt-1 justify-center text-lg" />
            <Link href={`${base}/product/${current.slug}`} onClick={(e) => e.stopPropagation()} className="lux-link mt-5 inline-block cursor-pointer bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">Ver producto</Link>
          </div>
        </div>,
        host
      )}
    </section>
  );
}

/** Overlay photo: fades the photo's baked-in backdrop and ground shadow softly instead of ending in a hard line at its border. */
function SoftPhoto({ src, alt, zoom }: { src: string; alt: string; zoom?: number }) {
  const [shape, setShape] = useState<PhotoShape | null>(null);
  useEffect(() => {
    let live = true;
    setShape(null);
    photoShape(src).then((v) => { if (live) setShape(v); });
    return () => { live = false; };
  }, [src]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="async"
      className="max-h-[56vh] w-auto max-w-full select-none object-contain mix-blend-multiply"
      style={{ ...(shape ? softMask(shape.box) : {}), ...(zoom ? { transform: `scale(${zoom})` } : {}) }}
    />
  );
}
