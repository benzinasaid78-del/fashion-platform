"use client";
// Placeholder illustrations used until real product photos are uploaded.
import { useEffect, useRef, useState } from "react";
import type { Silhouette } from "@/lib/types";

const shapes: Record<Silhouette, string> = {
  dress: "M82 50h36l-4 45 36 150H50L86 95z",
  tee: "M70 70l30 8 30-8 35 30-18 25-14-9v109H67V116l-14 9-18-25z",
  shirt: "M72 62l28 18 28-18 28 20 12 130-22 3-9-83v100H63V132l-9 83-22-3 12-130z",
  trousers: "M68 55h64l12 200h-32l-12-135-12 135H56z",
  jacket: "M70 55l30 40 30-40 30 22 14 140-25 4-8-90v119H59V131l-8 90-25-4 14-140z",
  skirt: "M74 90h52l30 125H44z",
  knit: "M72 75q28 20 56 0l30 20 14 120-24 3-10-75v77H62v-77l-10 75-24-3 14-120z",
  shoe: "M35 165q35 5 55-30l30 28q50 8 52 35v14H35z",
  bag: "M45 125h110l10 100H35zM75 125q0-55 25-55t25 55h-9q0-45-16-45t-16 45z",
  belt: "M25 140h150v24H25zM125 130h38v44h-38z",
  hat: "M65 170q0-70 35-70t35 70zM25 170h150q-10 22-75 22t-75-22z",
  watch: "M85 50h30v60H85zM85 190h30v60H85zM100 105a45 45 0 1 0 .1 0z",
};

export const silhouettePath = (s: Silhouette) => shapes[s];

export function Art({ shape, color, label, tone = 0 }: { shape: Silhouette; color: string; label: string; tone?: number }) {
  const backgrounds = ["#ebe6de", "#e2d9ca", "#d9d6d0"];
  return (
    <svg viewBox="0 0 200 270" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label={label}>
      <rect width="200" height="270" fill={backgrounds[tone % backgrounds.length]} />
      <ellipse cx="100" cy="250" rx="62" ry="5" fill="#000" opacity=".07" />
      <path d={shapes[shape]} fill={color} stroke="#00000022" />
    </svg>
  );
}

/** Shows the uploaded photo, or the illustration when there is none. */
/**
 * A product photo is always shown whole, never cropped: it is fitted inside its frame on a soft panel,
 * and a white photo background melts into that panel. Banner photos (imgClass with its own object-*) still fill their frame.
 */
/**
 * Studio photos often have a light grey background that is a little darker than the frame, which shows as a box.
 * We read the colour along the photo's border; when it is a plain, light, neutral background we brighten the photo just
 * enough for that background to become white, and the multiply blend then lets the frame colour show through.
 * Returns the brightness factor to apply, or 1 when the photo should be left alone (transparent, busy or dark border).
 */
function backgroundLift(img: HTMLImageElement): number {
  try {
    const w = 64;
    const h = Math.max(8, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth)));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return 1;
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const ring: number[][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x > 1 && x < w - 2 && y > 1 && y < h - 2) continue;
        const i = (y * w + x) * 4;
        ring.push([d[i], d[i + 1], d[i + 2], d[i + 3]]);
      }
    }
    if (ring.some((p) => p[3] < 250)) return 1; // already transparent: nothing to fix
    const mean = [0, 1, 2].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length);
    const spread = Math.max(...ring.map((p) => Math.max(Math.abs(p[0] - mean[0]), Math.abs(p[1] - mean[1]), Math.abs(p[2] - mean[2]))));
    const lum = (mean[0] + mean[1] + mean[2]) / 3;
    const tint = Math.max(...mean) - Math.min(...mean);
    if (spread > 14 || lum < 175 || tint > 14) return 1; // busy, dark or coloured background
    return Math.min(1.3, Math.max(1, 255 / lum));
  } catch {
    return 1; // the picture could not be read (other website): keep it as it is
  }
}

export function ProductImage({ src, imgClass = "", eager = false, zoom = 1, ...art }: { src?: string; imgClass?: string; eager?: boolean; zoom?: number; shape: Silhouette; color: string; label: string; tone?: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  const [lift, setLift] = useState(1);
  const [cors, setCors] = useState(true); // needed to read the border colour; dropped if the host refuses it
  const loaded = () => {
    setReady(true);
    if (ref.current) setLift(backgroundLift(ref.current));
  };
  // a photo that was already cached never fires onLoad again
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) loaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, cors]);
  if (!src) return <Art {...art} />;
  const fills = /(^|\s)(md:)?object-(cover|top|bottom|left|right|center)/.test(imgClass);
  return (
    <div className={`photo-panel h-full w-full ${!fills && ready ? "bg-[#efebe4]" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt={art.label}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
        crossOrigin={cors ? "anonymous" : undefined}
        onError={() => cors && setCors(false)}
        onLoad={loaded}
        style={zoom !== 1 || lift !== 1 ? { transform: zoom !== 1 ? `scale(${zoom})` : undefined, filter: lift !== 1 ? `brightness(${lift.toFixed(3)})` : undefined } : undefined}
        className={`h-full w-full ${fills ? "object-cover" : "object-contain mix-blend-multiply"} transition-opacity duration-700 ease-out ${ready ? "opacity-100" : "opacity-0"} ${imgClass}`}
      />
    </div>
  );
}
