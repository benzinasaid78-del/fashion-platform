// Storefront data. Without environment variables it serves the built-in demo data.
import * as demo from "./sample-data";
import { createSupabase } from "./supabase";
import type { Category, Product, Store } from "./types";

const db = createSupabase(false);

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Database error: ${result.error.message}`);
  return result.data;
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  if (!db) return demo.stores.find((s) => s.slug === slug) ?? null;
  const row: any = check(await db.from("stores").select("*").eq("slug", slug).maybeSingle());
  if (!row) return null;
  const d = demo.stores[0];
  const s = row.settings ?? {};
  return {
    ...d,
    ...s,
    hero: { ...d.hero, ...s.hero },
    promo: { ...d.promo, ...s.promo },
    social: { ...d.social, ...s.social },
    id: row.id,
    slug: row.slug,
    name: row.name,
    currency: row.currency,
  };
}

/** The storefront identifies categories by slug. */
export async function getCategories(storeId: string): Promise<Category[]> {
  if (!db) return demo.categories.filter((c) => c.storeId === storeId);
  const rows: any[] = check(await db.from("categories").select("*").eq("store_id", storeId).order("position")) ?? [];
  const slugs = new Map<string, string>(rows.map((r) => [r.id, r.slug]));
  return rows.map((r) => ({ id: r.slug, storeId, parentId: r.parent_id ? slugs.get(r.parent_id) ?? null : null, name: r.name, slug: r.slug, order: r.position }));
}

export async function getProducts(storeId: string): Promise<Product[]> {
  if (!db) return demo.products.filter((p) => p.storeId === storeId && p.status === "active");
  const rows: any[] =
    check(
      await db.from("products").select("*, categories(slug), product_variants(*)").eq("store_id", storeId).eq("status", "active").order("created_at", { ascending: false }),
    ) ?? [];
  return rows.map((r) => {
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
      price: Number(r.price),
      salePrice: r.sale_price === null ? null : Number(r.sale_price),
      status: r.status,
      featured: r.featured,
      isNew: r.is_new,
      unitsSold: 0, // calculated from orders in Phase 3
      createdAt: r.created_at,
      silhouette: r.silhouette,
      images: r.images ?? [],
      colors: [...new Map(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex }])).values()],
      sizes: [...new Set<string>(variants.map((v) => v.size))],
      variants: variants.map((v) => ({ id: v.id, color: v.color, size: v.size, stock: v.stock })),
    };
  });
}
