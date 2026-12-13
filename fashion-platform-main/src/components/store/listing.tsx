"use client";
import { useState, type ReactNode } from "react";
import type { Category, Product } from "@/lib/types";
import { discount, finalPrice, totalStock } from "@/lib/utils";
import { Dropdown } from "./dropdown";
import { ProductGrid } from "./product-card";

const empty = { category: "", size: "", color: "", brand: "", max: "", inStock: false, sale: false };
const unique = (list: string[]) => [...new Set(list)];

export function Listing({ products, categories, base, dark = false, toolbar = true }: { products: Product[]; categories: Category[]; base: string; dark?: boolean; toolbar?: boolean }) {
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
      : b.createdAt.localeCompare(a.createdAt),
    );

  const select = (label: string, key: "category" | "size" | "color" | "brand", options: [string, string][]): ReactNode =>
    options.length > 1 && (
      <div className="block text-xs uppercase tracking-widest">
        <span className="mb-1 block">{label}</span>
        <Dropdown label={label} value={f[key]} onChange={(v) => set({ [key]: v })} options={[["", "Todos"], ...options]} />
      </div>
    );
  const plain = (list: string[]) => unique(list.filter(Boolean)).map((x) => [x, x] as [string, string]);

  return (
    <div>
      {toolbar && (
        <>
      <div className="sticky top-[64px] z-10 -mx-4 flex items-center justify-between border-y border-line bg-paper px-4 py-3 text-xs uppercase tracking-widest lg:top-[101px] lg:-mx-8 lg:px-8 xl:-mx-12 xl:px-12">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="whitespace-nowrap">{open ? "Ocultar filtros" : "Filtros"}</button>
        <span className="whitespace-nowrap text-muted">{shown.length} artículos</span>
        <Dropdown
          variant="bare"
          align="right"
          label="Ordenar"
          value={sort}
          onChange={setSort}
          options={[["newest", "Novedades"], ["price-asc", "Precio: de menor a mayor", "Precio ↑"], ["price-desc", "Precio: de mayor a menor", "Precio ↓"]]}
        />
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
        </>
      )}
      <div className={toolbar ? "pt-6" : "pt-2"}>
        {shown.length ? <ProductGrid products={shown} base={base} dark={dark} /> : <p className="py-20 text-center text-muted">{toolbar ? "No hay productos con esos filtros." : "Todavía no hay productos aquí."}</p>}
      </div>
    </div>
  );
}
