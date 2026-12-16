/**
 * Reads a rack photo in the browser and reports, as fractions of its size:
 *  - top / neck: where the hanger's wire begins and where its wooden neck starts (so every hanger can be hung at the same height),
 *  - box: the bounding box of the solid garment (left, right, bottom), used to fade the photo's baked-in ground shadow
 *    out softly instead of letting it end in a hard line at the photo's border.
 * Returns null when the photo cannot be read (for example no CORS); callers then fall back to the plain photo.
 */
export type PhotoShape = { neck: number; top: number; /** horizontal position of the hanger's wire, as a fraction of the photo's width */ wireX: number; box: { l: number; r: number; b: number } };

const cache = new Map<string, Promise<PhotoShape | null>>();

export function photoShape(src: string): Promise<PhotoShape | null> {
  let hit = cache.get(src);
  if (!hit) {
    hit = new Promise<PhotoShape | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const W = 200;
          const H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * W));
          const c = document.createElement("canvas");
          c.width = W;
          c.height = H;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, W, H);
          const d = ctx.getImageData(0, 0, W, H).data;
          // is there a transparent background? otherwise compare with the corners' colour
          const corner = (x: number, y: number) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
          const cs = [corner(0, 0), corner(W - 1, 0), corner(0, H - 1), corner(W - 1, H - 1)];
          const opaque = cs.every((p) => p[3] > 200);
          const bg = cs[0];
          const solid = (x: number, y: number) => {
            const i = (y * W + x) * 4;
            if (!opaque) return d[i + 3] > 200;
            return d[i + 3] > 200 && Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 90;
          };
          let l = W, r = -1, b = -1;
          for (let y = 0; y < H; y++) {
            let n = 0;
            for (let x = 0; x < W; x++) if (solid(x, y)) { n++; if (x < l) l = x; if (x > r) r = x; }
            if (n >= 3) b = y;
          }
          if (r < 0 || b < 0) return resolve(null);
          // the hanger: wire = thin, neck = first row clearly wider
          const limit = Math.floor(H * 0.5);
          let top = -1;
          let neck = -1;
          const xs: number[] = [];
          for (let y = 0; y < limit; y++) {
            let n = 0;
            let sx = 0;
            for (let x = 0; x < W; x++) {
              const i = (y * W + x) * 4;
              if (d[i + 3] > 40 && Math.min(d[i], d[i + 1], d[i + 2]) < 235) { n++; sx += x + 0.5; }
            }
            if (n > 0 && n < 10) xs.push(sx / n / W);
            if (n > 0 && top < 0) top = y;
            if (n >= 10) { neck = y; break; }
          }
          if (neck < 0) return resolve(null);
          xs.sort((p, q) => p - q);
          resolve({ wireX: xs.length ? xs[Math.floor(xs.length / 2)] : 0.5, neck: neck / H, top: (top < 0 ? neck : top) / H, box: { l: l / W, r: (r + 1) / W, b: (b + 1) / H } });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    cache.set(src, hit);
  }
  return hit;
}

/** CSS mask that keeps the garment solid and fades the photo's shadow/backdrop out before it reaches the photo's border. */
export function softMask(box: PhotoShape["box"]): { WebkitMaskImage: string; maskImage: string; WebkitMaskComposite: string; maskComposite: string } {
  const pc = (v: number) => `${(Math.min(1, Math.max(0, v)) * 100).toFixed(2)}%`;
  const l = box.l - 0.03;
  const r = box.r + 0.03;
  const horizontal = `linear-gradient(to right, ${l > 0.01 ? `transparent 0%, #000 ${pc(l)}` : "#000 0%"}, ${r < 0.99 ? `#000 ${pc(r)}, transparent 100%` : "#000 100%"})`;
  const vertical = box.b < 0.995 ? `linear-gradient(to bottom, #000 ${pc(box.b)}, transparent 100%)` : "linear-gradient(#000, #000)";
  const value = `${horizontal}, ${vertical}`;
  return { WebkitMaskImage: value, maskImage: value, WebkitMaskComposite: "source-in", maskComposite: "intersect" };
}
