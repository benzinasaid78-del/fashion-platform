"use client";
import { useState } from "react";
import { money, PRODUCT_STATUS, stockLevel } from "@/lib/utils";
import { unwrap, useAction, useAdmin, useLoad } from "./context";
import { categoryLabel, loadCategories, loadProducts, randomId, units } from "./data";
import { ProductEditor } from "./product-editor";
import { Badge, button, DataTable, ghost, Panel, State, stockTone, Title } from "./ui";

export function ProductManager() {
  const { sb, store } = useAdmin();
  const { data, error, reload } = useLoad(async () => ({ products: await loadProducts(sb, store.id), categories: await loadCategories(sb, store.id) }));
  const [editing, setEditing] = useState<any>(undefined); // undefined = list, null = new
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const { busy, run, feedback } = useAction();

  if (!data) return <State error={error} />;
  if (editing !== undefined)
    return <ProductEditor product={editing} categories={data.categories} onDone={(saved) => { setEditing(undefined); if (saved) reload(); }} />;

  async function duplicate(p: any) {
    const suffix = randomId();
    await run(async () => {
      unwrap(
        await sb.rpc("save_product", {
          p_store: store.id,
          p_id: null,
          p: { ...p, name: `${p.name} (copia)`, sku: `${p.sku}-${suffix}`, slug: `${p.slug}-${suffix}`, status: "draft" },
          // a copy starts with no stock
          p_variants: p.product_variants.map((v: any) => ({ color: v.color, color_hex: v.color_hex, size: v.size, stock: 0 })),
        }),
      );
      reload();
    }, "Copiado como borrador, sin stock.");
  }

  async function remove(p: any) {
    if (!window.confirm(`¿Eliminar "${p.name}" y su stock? No se puede deshacer.`)) return;
    await run(async () => {
      unwrap(await sb.from("products").delete().eq("id", p.id));
      reload();
    }, "Producto eliminado.");
  }

  const shown = data.products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()) && (!status || p.status === status));

  return (
    <>
      <Title>Productos</Title>
      <button className={`${button} mb-4`} onClick={() => setEditing(null)}>+ Añadir producto</button>
      {feedback}
      <Panel>
        <div className="mb-4 flex gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar nombre o referencia" aria-label="Buscar productos" className="min-w-0 flex-1 border border-line bg-paper px-3 py-2" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Estado" className="border border-line bg-paper px-2 text-sm">
            <option value="">Todos</option>
            <option value="active">Activo</option>
            <option value="draft">Borrador</option>
            <option value="archived">Archivado</option>
          </select>
        </div>
        <DataTable
          head={["Producto", "Categoría", "Precio", "Stock", "Estado", "Acciones"]}
          rows={shown.map((p) => ({
            key: p.id,
            cells: [
              <span key="n">{p.name}<br /><span className="text-muted">{p.sku}</span></span>,
              categoryLabel(data.categories, p.category_id),
              money(Number(p.sale_price ?? p.price), store.currency),
              <Badge key="s" tone={stockTone[stockLevel(units(p))]}>{units(p)} uds.</Badge>,
              <Badge key="t">{PRODUCT_STATUS[p.status]}</Badge>,
              <span key="a" className="inline-flex gap-1">
                <button className={ghost} disabled={busy} onClick={() => setEditing(p)}>Editar</button>
                <button className={ghost} disabled={busy} onClick={() => duplicate(p)}>Copiar</button>
                <button className={ghost} disabled={busy} onClick={() => remove(p)}>Eliminar</button>
              </span>,
            ],
          }))}
        />
      </Panel>
    </>
  );
}
