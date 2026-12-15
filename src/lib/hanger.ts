/**
 * Finds where the hanger's wire begins (top) and where its wooden neck starts (neck), as fractions of the rack photo's height, by looking at the
 * width of the opaque shape row by row: the hanger's wire is a hair-thin line and the neck is clearly wider.
 * Photos differ in how long their wire is, so the rack uses this to place every hanger at the same height under the rod.
 * Runs in the browser; returns null when the photo cannot be read (for example no CORS) and the caller falls back.
 */
const cache = new Map<string, Promise<{ neck: number; top: number } | null>>();

export function hangerTop(src: string): Promise<{ neck: number; top: number } | null> {
  let hit = cache.get(src);
  if (!hit) {
    hit = new Promise<{ neck: number; top: number } | null>((resolve) => {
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
          const limit = Math.floor(H * 0.5);
          let top = -1;
          for (let y = 0; y < limit; y++) {
            let n = 0;
            for (let x = 0; x < W; x++) {
              const i = (y * W + x) * 4;
              if (d[i + 3] > 40 && Math.min(d[i], d[i + 1], d[i + 2]) < 235) n++;
            }
            if (n > 0 && top < 0) top = y;
            if (n >= 10) return resolve({ neck: y / H, top: top < 0 ? y / H : top / H });
          }
          resolve(null);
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
