import type { CSSProperties } from "react";
import type { RodArt, RackRods } from "./types";

/** Where the rod is in a rod picture. Every number is a fraction of the picture's WIDTH (so it scales with the picture), except `ratio` = height / width. */
export type RodGeo = Pick<RodArt, "edge" | "mid" | "shift" | "ratio" | "half">;

/** The two pictures shipped in public/rack (a straight chrome rod on a white background): phone/tablet = rod.webp, computer = rod-wide.webp. */
export const DEFAULT_RODS: Record<"mobile" | "desktop", RodGeo & { url: string }> = {
  mobile: { url: "/rack/rod.webp", edge: 0.3127, mid: 0.3127, shift: 0.252, ratio: 1.4994, half: 0.0115 },
  desktop: { url: "/rack/rod-wide.webp", edge: 0.1649, mid: 0.1649, shift: 0.107, ratio: 0.5, half: 0.0084 },
};

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const okUrl = (u: unknown): u is string => typeof u === "string" && /^(https:\/\/|\/)/.test(u);

/** The owner's rod picture if it is valid, otherwise the shipped one. */
function pick(kind: "mobile" | "desktop", art?: RodArt): RodGeo & { url: string } {
  const d = DEFAULT_RODS[kind];
  if (!art || !okUrl(art.url)) return d;
  return { url: art.url, edge: num(art.edge, 0, 1.5, d.edge), mid: num(art.mid, 0, 1.5, d.mid), shift: num(art.shift, 0, 1.5, d.shift), ratio: num(art.ratio, 0.2, 3, d.ratio), half: num(art.half, 0.002, 0.08, d.half) };
}

/** Everything the rail needs to place the garments on the rod pictures: the picture addresses, CSS variables for the spacer / lift / hook size, and the rod's sag for each size of screen. */
export function rodLayout(rods?: RackRods) {
  const m = pick("mobile", rods?.mobile);
  const d = pick("desktop", rods?.desktop);
  const p = (n: number) => `${(n * 100).toFixed(2)}%`;
  const vars = {
    "--sm": p(m.edge - m.shift), // the spacer above the garments, in % of the width (the rod's edge height once the picture is lifted)
    "--sd": p(d.edge - d.shift),
    "--tm": `-${((m.shift / m.ratio) * 100).toFixed(2)}%`, // how far the picture is lifted, in % of its own height
    "--td": `-${((d.shift / d.ratio) * 100).toFixed(2)}%`,
    "--hm": `${(m.half * 100).toFixed(2)}cqw`, // half the rod's thickness
    "--hd": `${(d.half * 100).toFixed(2)}cqw`,
  } as CSSProperties;
  return { mobileUrl: m.url, desktopUrl: d.url, vars, sagM: Math.max(0, m.mid - m.edge), sagD: Math.max(0, d.mid - d.edge) };
}

/** Reads a rod picture (a rod on a plain white background) in the browser and finds where the rod is. Throws a message the owner can read. */
export async function analyseRod(file: Blob): Promise<RodGeo> {
  const bmp = await createImageBitmap(file);
  const W = Math.min(bmp.width, 900);
  const H = Math.round((bmp.height * W) / bmp.width);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H).data;
  const g = (x: number, y: number) => {
    const i = (y * W + x) * 4;
    return (px[i] + px[i + 1] + px[i + 2]) / 3;
  };
  for (const [x, y] of [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3]]) if (g(x, y) < 235) throw new Error("La imagen debe tener el fondo blanco liso.");
  const solid = (x: number, y: number) => g(x, y) < 235;
  const span = (x: number) => {
    let a = -1;
    let b = -1;
    for (let y = 0; y < H; y++) if (solid(x, y)) { if (a < 0) a = y; b = y; }
    return a < 0 ? null : { a, b };
  };
  const mid = span(Math.round(W * 0.5));
  const near = span(Math.round(W * 0.0625));
  if (!mid || !near) throw new Error("No encuentro la barra en la imagen. Debe cruzar la imagen de lado a lado.");
  let top = H;
  for (let y = 0; y < H && top === H; y++) for (let x = 0; x < W; x += 2) if (solid(x, y)) { top = y; break; }
  const cMid = (mid.a + mid.b) / 2 / W;
  const cNear = (near.a + near.b) / 2 / W;
  const sag = Math.max(0, (cMid - cNear) / 0.7656); // 0.7656 = (2·0.0625 − 1)²: the same parabola the garments ride on
  const edge = cMid - sag;
  const half = (mid.b - mid.a + 1) / 2 / W;
  const shift = Math.max(0, Math.min(top / W - 0.05, edge - 0.03));
  const r = (n: number) => Math.round(n * 10000) / 10000;
  if (half < 0.002 || half > 0.08) throw new Error("No reconozco la barra: debe ser una barra horizontal sobre fondo blanco.");
  return { edge: r(edge), mid: r(cMid), shift: r(shift), ratio: r(bmp.height / bmp.width), half: r(half) };
}
