"use client";
import { useState, type ReactNode } from "react";
import type { Category, Product } from "@/lib/types";
import { discount, finalPrice, totalStock } from "@/lib/utils";
import { ProductGrid } from "./product-card";

const empty = { category: "", size: "", color: "", brand: "", max: "", inStock: false, sale: false };
const unique = (list: string[]) => [...new Set(list)];

export function Listing({ products, categories, base }: { products: Product[]; categories: Category[]; base: string }) {
  const [f, setF] = useState(empty);
  const [sort, setSort] = useState("newest");
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<typeof empty>) => setF((old) => ({ ...old, ...patch }));

  const shown = products
    .filter(
      (p) =>
        (!f.category || p.categoryId === f.category) &&
        (!f.brand || p.brand === f.brand) &&
        (!f.max || finalPrice(p) <= Number(f.max)) &&
        (!f.sale || discount(p) > 0) &&
        (!f.inStock || totalStock(p) > 0) &&
        // size, colour and availability must match the same variant
        ((!f.size && !f.color) || p.variants.some((v) => (!f.size || v.size === f.size) && (!f.color || v.color === f.color) && (!f.inStock || v.stock > 0))),
    )
    .sort((a, b) =>
      sort === "price-asc" ? finalPrice(a) - finalPrice(b)
      : sort === "price-desc" ? finalPrice(b) - finalPrice(a)
      : sort === "popular" ? b.unitsSold - a.unitsSold
      : b.createdAt.localeCompare(a.createdAt),
    );

  const select = (label: string, key: "category" | "size" | "color" | "brand", options: [string, string][]): ReactNode =>
    options.length > 1 && (
      <label className="block text-xs uppercase tracking-widest">
        {label}
        <select value={f[key]} onChange={(e) => set({ [key]: e.target.value })} className="mt-1 block w-full border border-line bg-surface p-2 text-sm normal-case tracking-normal">
          <option value="">Todos</option>
          {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
    );
  const plain = (list: string[]) => unique(list).map((x) => [x, x] as [string, string]);

  return (
    <div>
      <div className="flex items-center justify-between border-y border-line py-3 text-xs uppercase tracking-widest">
        <button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Ocultar filtros" : "Filtros"}</button>
        <span className="text-muted">{shown.length} artículos</span>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar" className="bg-transparent uppercase">
          <option value="newest">Novedades</option>
          <option value="popular">Más vendidos</option>
          <option value="price-asc">Precio ↑</option>
          <option value="price-desc">Precio ↓</option>
        </select>
      </div>
      {open && (
        <div className="grid grid-cols-2 gap-4 border-b border-line py-5 md:grid-cols-4">
          {select("Categoría", "category", unique(products.map((p) => p.categoryId)).map((id) => {
            const c = categories.find((x) => x.id === id);
            const parent = categories.find((x) => x.id === c?.parentId);
            return [id, `${parent ? parent.name + " · " : ""}${c?.name ?? id}`];
          }))}
          {select("Talla", "size", plain(products.flatMap((p) => p.sizes)))}
          {select("Color", "color", plain(products.flatMap((p) => p.colors.map((c) => c.name))))}
          {select("Marca", "brand", plain(products.map((p) => p.brand)))}
          <label className="block text-xs uppercase tracking-widest">
            Precio máximo (€)
            <input type="number" min="0" inputMode="numeric" value={f.max} onChange={(e) => set({ max: e.target.value })} className="mt-1 block w-full border border-line bg-surface p-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.inStock} onChange={(e) => set({ inStock: e.target.checked })} />Solo disponibles</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.sale} onChange={(e) => set({ sale: e.target.checked })} />En rebajas</label>
          <button onClick={() => setF(empty)} className="justify-self-start text-sm underline">Quitar filtros</button>
        </div>
      )}
      <div className="pt-8">
        {shown.length ? <ProductGrid products={shown} base={base} /> : <p className="py-20 text-center text-muted">No hay productos con esos filtros.</p>}
      </div>
    </div>
  );
}
