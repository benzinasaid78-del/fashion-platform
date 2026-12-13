/**
 * Removes a plain light background (studio photos) in the browser, so a shoe can sit on the dark page.
 * Returns a transparent PNG, or null when the photo does not have a uniform light background.
 * Light, low-colour pixels connected to the photo's edge are background; their darker part
 * (the soft floor shadow) becomes a translucent black shadow instead of a grey patch.
 */
export async function cutoutLightBackground(file: Blob, maxSide = 1400): Promise<Blob | null> {
  return fitProduct(file, maxSide);
}

/**
 * Finds the product in a studio photo, removes the plain light background, crops tightly around the
 * product (keeping its soft shadow) and adds an even margin, so every product fills its frame the same way.
 * Returns a transparent WebP, or null when the photo has no plain light background (then it is uploaded as is).
 */
export async function fitProduct(file: Blob, maxSide = 1400): Promise<Blob | null> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const low = (i: number) => Math.min(d[i], d[i + 1], d[i + 2]);
  const grey = (i: number) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) <= 36;
  const LIGHT = 150; // anything at least this bright and nearly colourless may be background
  const bg = (p: number) => low(p * 4) >= LIGHT && grey(p * 4);

  // is the border really a light, plain background?
  let edge = 0;
  let bright = 0;
  const probe = (p: number) => {
    edge++;
    if (low(p * 4) >= 215 && grey(p * 4)) bright++;
  };
  for (let x = 0; x < w; x++) (probe(x), probe((h - 1) * w + x));
  for (let y = 0; y < h; y++) (probe(y * w), probe(y * w + w - 1));
  if (bright / edge < 0.9) return null;

  // flood fill from every border pixel through background-like pixels
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (p: number) => {
    if (!seen[p] && bg(p)) {
      seen[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) (push(x), push((h - 1) * w + x));
  for (let y = 0; y < h; y++) (push(y * w), push(y * w + w - 1));
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  // one more ring: the anti-aliased rim of the shoe still carries some white
  const ring: number[] = [];
  for (let p = 0; p < w * h; p++) {
    if (seen[p]) continue;
    const x = p % w;
    if ((x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < w * (h - 1) && seen[p + w])) {
      if (low(p * 4) >= 110 && grey(p * 4)) ring.push(p);
    }
  }
  ring.forEach((p) => (seen[p] = 1));

  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (seen[p]) {
      // white -> fully transparent, darker grey (shadow) -> translucent black
      const a = Math.max(0, Math.min(1, (250 - low(i)) / (250 - 110)));
      d[i] = d[i + 1] = d[i + 2] = 0;
      d[i + 3] = Math.round(a * a * 255 * 0.85);
    }
  }
  ctx.putImageData(img, 0, 0);

  // bounding box of what is left (solid product pixels; the faint shadow only extends it a little)
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 90) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if ((bw * bh) / (w * h) < 0.02) return null; // nothing recognisable: do not touch the photo
  const pad = Math.round(Math.max(bw, bh) * 0.07);
  const cx = Math.max(0, x0 - pad);
  const cy = Math.max(0, y0 - pad);
  const cw = Math.min(w, x1 + pad + 1) - cx;
  const ch = Math.min(h, y1 + pad + 1) - cy;
  const out = document.createElement("canvas");
  out.width = cw;
  out.height = ch;
  out.getContext("2d")!.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  const webp: Blob | null = await new Promise((ok) => out.toBlob(ok, "image/webp", 0.9));
  if (webp && webp.type === "image/webp") return webp;
  return new Promise((ok) => out.toBlob(ok, "image/png"));
}
