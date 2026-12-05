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
export async function uploadImage(sb: any, storeId: string, file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Usa una imagen JPG, PNG o WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5 MB.");
  const path = `${storeId}/${Date.now()}-${randomId()}.${file.type.split("/")[1]}`;
  const { error } = await sb.storage.from("product-images").upload(path, file);
  if (error) throw new Error(error.message);
  return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}
