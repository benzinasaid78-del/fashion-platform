import type { Category, Product } from "./types";

export const LOW_STOCK = 5;

export const money = (n: number, currency = "EUR") => new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(n);
export const date = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(iso));
export const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date());

export const finalPrice = (p: Product) => p.salePrice ?? p.price;
export const discount = (p: Product) => (p.salePrice === null ? 0 : Math.round((1 - p.salePrice / p.price) * 100));
export const totalStock = (p: Product) => p.variants.reduce((n, v) => n + v.stock, 0);

export type StockLevel = "out" | "low" | "ok";
export const stockLevel = (units: number): StockLevel => (units === 0 ? "out" : units <= LOW_STOCK ? "low" : "ok");

export const PRODUCT_STATUS: Record<string, string> = { active: "Activo", draft: "Borrador", archived: "Archivado" };

/** A category slug plus its subcategories. */
export const categoryIds = (categories: Category[], id: string) => [id, ...categories.filter((c) => c.parentId === id).map((c) => c.id)];

/** Contact channels, hiding the demo placeholders. */
export function contacts(store: { whatsapp?: string; phone: string; email: string; address: string }) {
  return {
    whatsapp: (store.whatsapp ?? "").replace(/\D/g, ""),
    phone: store.phone.includes("000 000") ? "" : store.phone,
    email: store.email.endsWith("@example.com") ? "" : store.email,
    address: store.address.startsWith("Demo address") ? "" : store.address,
  };
}
export type Contacts = ReturnType<typeof contacts>;

/** How strong the shadow of the hanging garments on the wall is by default, in % of the old shadow (0 = none). Set by the owner in Ajustes. */
export const RACK_SHADOW_DEFAULT = 30;
/** How much of the hook's wire (the top of the garment photo) is hidden, in % of the photo's height, so the hanger sits closer under the rod like a real one (default). */
export const RACK_HOOK_DEFAULT = 8;
/** Visible black wire between the metal sleeve and the hanger's neck, and the sleeve's own length (tenths of the rod's half-thickness). */
export const RACK_WIRE_DEFAULT = 14;
export const RACK_SLEEVE_DEFAULT = 32;
