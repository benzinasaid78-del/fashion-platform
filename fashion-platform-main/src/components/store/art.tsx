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
 * True for a full photograph (model, close-up, detail): it has no transparency and its corners are not a plain light studio
 * background. Those fill a thumbnail edge to edge; cut-outs and studio shots stay whole on the panel.
 */
function isScene(img: HTMLImageElement): boolean {
  try {
    const w = 24;
    const h = Math.max(8, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth)));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, w, h);
    const px = [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data);
    if (px.some((d) => d[3] < 250)) return false; // transparent corner: a cut-out
    const light = px.every((d) => d[0] > 205 && d[1] > 205 && d[2] > 205 && Math.max(d[0], d[1], d[2]) - Math.min(d[0], d[1], d[2]) < 24);
    return !light;
  } catch {
    return false; // could not be read: keep the photo whole
  }
}

export function ProductImage({ src, imgClass = "", eager = false, zoom = 1, smart = false, ...art }: { src?: string; imgClass?: string; eager?: boolean; zoom?: number; smart?: boolean; shape: Silhouette; color: string; label: string; tone?: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  const [scene, setScene] = useState(false);
  const [cors, setCors] = useState(smart); // needed to look at the pixels; dropped if the host refuses it
  const loaded = () => {
    setReady(true);
    if (smart && cors && ref.current) setScene(isScene(ref.current));
  };
  // a photo that was already cached never fires onLoad again
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) loaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, cors]);
  if (!src) return <Art {...art} />;
  const fills = scene || /(^|\s)(md:)?object-(cover|top|bottom|left|right|center)/.test(imgClass);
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
        style={zoom !== 1 ? { transform: `scale(${zoom})` } : undefined}
        className={`h-full w-full ${fills ? "object-cover" : "object-contain mix-blend-multiply"} transition-opacity duration-700 ease-out ${ready ? "opacity-100" : "opacity-0"} ${imgClass}`}
      />
    </div>
  );
}
