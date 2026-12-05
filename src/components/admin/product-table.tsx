"use client";
import { useState } from "react";
import { money, stockLevel } from "@/lib/utils";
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
          p: { ...p, name: `${p.name} (copy)`, sku: `${p.sku}-${suffix}`, slug: `${p.slug}-${suffix}`, status: "draft" },
          // a copy starts with no stock
          p_variants: p.product_variants.map((v: any) => ({ color: v.color, color_hex: v.color_hex, size: v.size, stock: 0 })),
        }),
      );
      reload();
    }, "Copied as a draft with zero stock.");
  }

  async function remove(p: any) {
    if (!window.confirm(`Delete "${p.name}" and its stock? This cannot be undone.`)) return;
    await run(async () => {
      unwrap(await sb.from("products").delete().eq("id", p.id));
      reload();
    }, "Product deleted.");
  }

  const shown = data.products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()) && (!status || p.status === status));

  return (
    <>
      <Title>Products</Title>
      <button className={`${button} mb-4`} onClick={() => setEditing(null)}>+ Add product</button>
      {feedback}
      <Panel>
        <div className="mb-4 flex gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or SKU" aria-label="Search products" className="min-w-0 flex-1 border border-line bg-paper px-3 py-2" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="border border-line bg-paper px-2 text-sm">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <DataTable
          head={["Product", "Category", "Price", "Stock", "Status", "Actions"]}
          rows={shown.map((p) => ({
            key: p.id,
            cells: [
              <span key="n">{p.name}<br /><span className="text-muted">{p.sku}</span></span>,
              categoryLabel(data.categories, p.category_id),
              money(Number(p.sale_price ?? p.price), store.currency),
              <Badge key="s" tone={stockTone[stockLevel(units(p))]}>{units(p)} units</Badge>,
              <Badge key="t">{p.status}</Badge>,
              <span key="a" className="inline-flex gap-1">
                <button className={ghost} disabled={busy} onClick={() => setEditing(p)}>Edit</button>
                <button className={ghost} disabled={busy} onClick={() => duplicate(p)}>Copy</button>
                <button className={ghost} disabled={busy} onClick={() => remove(p)}>Delete</button>
              </span>,
            ],
          }))}
        />
      </Panel>
    </>
  );
}
