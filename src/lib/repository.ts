// The only place that knows where data comes from.
// Phase 2 replaces these bodies with database queries; pages stay unchanged.
import * as db from "./sample-data";
import type { ID } from "./types";

export const DEMO_STORE_ID: ID = "store_demo";

const own = <T extends { storeId: ID }>(items: T[], storeId: ID) => items.filter((i) => i.storeId === storeId);

export async function getStoreBySlug(slug: string) {
  return db.stores.find((s) => s.slug === slug) ?? null;
}
export async function getStore(id: ID) {
  return db.stores.find((s) => s.id === id) ?? null;
}
export async function getCategories(storeId: ID) {
  return own(db.categories, storeId).sort((a, b) => a.order - b.order);
}
export async function getProducts(storeId: ID, { includeHidden = false } = {}) {
  return own(db.products, storeId).filter((p) => includeHidden || p.status === "active");
}
export async function getOrders(storeId: ID) {
  return own(db.orders, storeId);
}
export async function getPromotions(storeId: ID) {
  return own(db.promotions, storeId);
}
export async function getAdjustments(storeId: ID) {
  return own(db.adjustments, storeId);
}
