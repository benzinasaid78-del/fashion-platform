import { fitProduct } from "@/lib/cutout";
import { unwrap } from "./context";

export async function loadCategories(sb: any, storeId: string): Promise<any[]> {
  return unwrap(await sb.from("categories").select("*").eq("store_id", storeId).order("position").order("name"));
}

export async function loadProducts(sb: any, storeId: string): Promise<any[]> {
  const rows = unwrap<any[]>(await sb.from("products").select("*, product_variants(*)").eq("store_id", storeId).order("created_at", { ascending: false }));
  rows.forEach((p) => p.product_variants.sort((a: any, b: any) => a.position - b.position));
  return rows;
}

export const units = (p: any): number => p.product_variants.reduce((n: number, v: any) => n + v.stock, 0);

export const categoryLabel = (categories: any[], id: string) => {
  const c = categories.find((x) => x.id === id);
  const parent = categories.find((x) => x.id === c?.parent_id);
  return c ? (parent ? `${parent.name} · ${c.name}` : c.name) : "";
};

export const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const randomId = () => Math.random().toString(36).slice(2, 7);

/** Uploads into this store's own folder and returns the public address. */
/** Resizes to at most 1600 px and re-encodes as WebP, so photos weigh a few hundred KB instead of several MB. */
async function shrink(file: File): Promise<Blob & { type: string }> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((ok) => c.toBlob(ok, "image/webp", 0.82));
    return blob && blob.type === "image/webp" && blob.size < file.size ? blob : file;
  } catch {
    return file; // never block an upload because of the optimisation
  }
}

/** cutout: removes a plain light background (for shoes on the dark page). Falls back to a normal upload if the photo has none. */
export async function uploadImage(sb: any, storeId: string, file: File, opts: { cutout?: boolean } = {}): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Usa una imagen JPG, PNG o WebP.");
  if (file.size > 25 * 1024 * 1024) throw new Error("La imagen supera 25 MB.");
  let small: Blob | null = null;
  if (opts.cutout) {
    try {
      small = await fitProduct(file);
    } catch {
      small = null;
    }
  }
  if (!small) small = await shrink(file);
  if (small.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5 MB incluso reducida.");
  const path = `${storeId}/${Date.now()}-${randomId()}.${small.type.split("/")[1] || "jpeg"}`;
  const { error } = await sb.storage.from("product-images").upload(path, small, { cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

/** Re-processes a photo that is already uploaded (fit the product to the frame). Returns the same address if nothing changes. */
export async function refitImage(sb: any, storeId: string, url: string): Promise<string> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return url;
    const blob = await res.blob();
    const fitted = await fitProduct(blob);
    if (!fitted || fitted.size > 5 * 1024 * 1024) return url;
    const path = `${storeId}/${Date.now()}-${randomId()}.${fitted.type.split("/")[1] || "webp"}`;
    const { error } = await sb.storage.from("product-images").upload(path, fitted, { cacheControl: "31536000" });
    if (error) return url;
    return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  } catch {
    return url;
  }
}

/** Every main category followed by its own sub-categories, in the owner's order: [id, label, label, depth]. */
export const categoryOptions = (categories: any[], mainOnly = false): [string, string, string, number][] => {
  const byOrder = (a: any, b: any) => (a.position ?? 0) - (b.position ?? 0) || String(a.name).localeCompare(String(b.name));
  const out: [string, string, string, number][] = [];
  for (const m of categories.filter((c) => !c.parent_id).sort(byOrder)) {
    out.push([m.id, m.name, m.name, 0]);
    if (!mainOnly) for (const c of categories.filter((x) => x.parent_id === m.id).sort(byOrder)) out.push([c.id, c.name, `${m.name} · ${c.name}`, 1]);
  }
  return out;
};
