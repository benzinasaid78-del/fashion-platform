// Clothing rack on the home page. The settings live in stores.settings.rack (the same JSON the other
// store settings use), and the garments are the store's existing products: nothing is duplicated.
import type { Product, RackSettings } from "./types";

export const RACK_MAX = 12;

const DEFAULTS: RackSettings = {
  enabled: false,
  title: "La percha",
  subtitle: "Toca una prenda para verla de cerca.",
  productIds: [],
};

/** Safe settings from whatever is stored (nothing, an older shape, or a partial object). */
export function readRack(raw: Partial<RackSettings> | null | undefined): RackSettings {
  const ids = Array.isArray(raw?.productIds) ? raw.productIds.filter((id): id is string => typeof id === "string") : [];
  return {
    enabled: raw?.enabled === true,
    title: raw?.title?.trim() || DEFAULTS.title,
    subtitle: typeof raw?.subtitle === "string" ? raw.subtitle : DEFAULTS.subtitle,
    productIds: [...new Set(ids)].slice(0, RACK_MAX),
  };
}

/**
 * The garments to hang, in the owner's order. `products` is the list the storefront already loads
 * (active products only), so a draft, archived or deleted product simply does not appear.
 */
export function rackProducts(rack: RackSettings, products: Product[]): Product[] {
  if (!rack.enabled) return [];
  const byId = new Map(products.map((p) => [p.id, p]));
  return rack.productIds.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
}
