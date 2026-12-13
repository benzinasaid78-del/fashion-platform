// Storefront data. Without environment variables it serves the built-in demo data.
import { cache } from "react";
import * as demo from "./sample-data";
import { createSupabase } from "./supabase";
import { today } from "./utils";
import type { Category, Product, Store } from "./types";

const db = createSupabase(false);

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Error de base de datos: ${result.error.message}`);
  return result.data;
}

// cache(): the layout, the page and the metadata ask for the same data; it is fetched once per request.
export const getStoreBySlug = cache(async (slug: string): Promise<Store | null> => {
  if (!db) return demo.stores.find((s) => s.slug === slug) ?? null;
  const row: any = check(await db.from("stores").select("*").eq("slug", slug).maybeSingle());
  if (!row) return null;
  const d = demo.stores[0];
  const s = row.settings ?? {};
  return {
    ...d,
    ...s,
    email: s.email ?? "",
    phone: s.phone ?? "",
    address: s.address ?? "",
    hero: { ...d.hero, ...s.hero },
    promo: { ...d.promo, ...s.promo },
    rack: { enabled: false, title: "Selección de temporada", productIds: [], ...s.rack },
    ticker: { enabled: true, text: "", ...s.ticker },
    social: { ...d.social, ...s.social },
    colors: { ...d.colors, ...s.colors },
    id: row.id,
    slug: row.slug,
    name: row.name,
    currency: row.currency,
  };
});

/** The storefront identifies categories by slug. */
export const getCategories = cache(async (storeId: string): Promise<Category[]> => {
  if (!db) return demo.categories.filter((c) => c.storeId === storeId);
  const rows: any[] = check(await db.from("categories").select("*").eq("store_id", storeId).order("position")) ?? [];
  const slugs = new Map<string, string>(rows.map((r) => [r.id, r.slug]));
  return rows.map((r) => ({ id: r.slug, storeId, parentId: r.parent_id ? slugs.get(r.parent_id) ?? null : null, name: r.name, slug: r.slug, order: r.position, image: r.image || undefined }));
});

export const getProducts = cache(async (storeId: string): Promise<Product[]> => {
  if (!db) return demo.products.filter((p) => p.storeId === storeId && p.status === "active");
  // both queries at once instead of one after the other
  const [productsRes, promos] = await Promise.all([
    db.from("products").select("*, categories(slug), product_variants(*)").eq("store_id", storeId).eq("status", "active").order("created_at", { ascending: false }),
    db.from("promotions").select("*, categories(slug)").eq("store_id", storeId).eq("active", true).lte("starts_on", today()).gte("ends_on", today()),
  ]);
  const rows: any[] = check(productsRes) ?? [];
  const running: any[] = check(promos) ?? [];
  return rows.map((r) => {
    // the best of the product's own sale price and any running promotion
    const slug: string = r.categories?.slug ?? "";
    const percent = Math.max(0, ...running.filter((p) => !p.category_id || slug === p.categories?.slug || slug.startsWith(`${p.categories?.slug}-`)).map((p) => p.percent));
    const price = Number(r.price);
    const own = r.sale_price === null ? price : Number(r.sale_price);
    const best = Math.min(own, Math.round(price * (100 - percent)) / 100);
    const variants: any[] = [...r.product_variants].sort((a, b) => a.position - b.position);
    return {
      id: r.id,
      storeId,
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      description: r.description,
      sku: r.sku,
      categoryId: r.categories?.slug ?? "",
      price,
      salePrice: best < price ? best : null,
      status: r.status,
      featured: r.featured,
      isNew: r.is_new,
      unitsSold: 0,
      createdAt: r.created_at,
      silhouette: r.silhouette,
      images: r.images ?? [],
      colorImages: r.color_images ?? {},
      imageZoom: r.image_zoom ?? {},
      colors: [...new Map(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex }])).values()],
      sizes: [...new Set<string>(variants.map((v) => v.size))],
      variants: variants.map((v) => ({ id: v.id, color: v.color, size: v.size, stock: v.stock })),
    };
  });
});
