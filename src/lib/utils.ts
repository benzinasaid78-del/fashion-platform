import type { Category, Order, Product } from "./types";

export const LOW_STOCK = 5;

export const money = (n: number, currency = "EUR") => new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(n);
export const date = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(iso));
export const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date());

export const finalPrice = (p: Product) => p.salePrice ?? p.price;
export const discount = (p: Product) => (p.salePrice === null ? 0 : Math.round((1 - p.salePrice / p.price) * 100));
export const totalStock = (p: Product) => p.variants.reduce((n, v) => n + v.stock, 0);
export const orderTotal = (o: Order) => o.lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0);

export type StockLevel = "out" | "low" | "ok";
export const stockLevel = (units: number): StockLevel => (units === 0 ? "out" : units <= LOW_STOCK ? "low" : "ok");

export const ORDER_STATUS: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  processing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Anulado",
};
export const PRODUCT_STATUS: Record<string, string> = { active: "Activo", draft: "Borrador", archived: "Archivado" };

/** A category slug plus its subcategories. */
export const categoryIds = (categories: Category[], id: string) => [id, ...categories.filter((c) => c.parentId === id).map((c) => c.id)];
