"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { loadProducts } from "@/components/admin/data";
import { Badge, button, DataTable, Field, input, Panel, State, stockTone, Title } from "@/components/admin/ui";
import { date, stockLevel } from "@/lib/utils";

const cell = { ok: "bg-paper", low: "bg-[#f3e2b8]", out: "bg-[#f2d5d0] text-sale" };

export default function InventoryPage() {
  const { sb, store } = useAdmin();
  const { data, error, reload } = useLoad(async () => ({
    products: await loadProducts(sb, store.id),
    history: unwrap<any[]>(await sb.from("stock_adjustments").select("*").eq("store_id", store.id).order("id", { ascending: false }).limit(30)),
  }));
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [change, setChange] = useState("");
  const [reason, setReason] = useState("Entrada de proveedor");
  const { busy, run, feedback } = useAction();

  if (!data) return <State error={error} />;
  const product = data.products.find((p) => p.id === productId) ?? data.products[0];
  const variants: any[] = product?.product_variants ?? [];
  const selected = variants.find((v) => v.id === variantId);
  const alerts = data.products
    .flatMap((p) => p.product_variants.map((v: any) => ({ p, v })))
    .filter(({ v }) => stockLevel(v.stock) !== "ok")
    .sort((a, b) => a.v.stock - b.v.stock);

  async function adjust(e: FormEvent) {
    e.preventDefault();
    await run(async () => {
      const delta = Number(change);
      if (!Number.isInteger(delta) || delta === 0) throw new Error("Escribe un número entero, por ejemplo 5 o -2.");
      if (selected.stock + delta < 0) throw new Error("El stock no puede ser negativo.");
      unwrap(await sb.rpc("adjust_stock", { p_variant: selected.id, p_delta: delta, p_reason: reason.trim() || "Cambio manual" }));
      setChange("");
      reload();
    }, "Stock actualizado.");
  }

  return (
    <>
      <Title>Inventario</Title>
      <div className="space-y-3">
        <Panel title="Stock por color y talla · toca una cifra para cambiarla">
          {product ? (
            <>
              <select value={product.id} onChange={(e) => { setProductId(e.target.value); setVariantId(""); }} aria-label="Producto" className="mb-4 w-full border border-line bg-paper p-2 md:w-80">
                {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                {variants.map((v) => (
                  <button key={v.id} onClick={() => setVariantId(v.id)} aria-pressed={v.id === variantId} className={`border p-3 text-center text-sm ${cell[stockLevel(v.stock)]} ${v.id === variantId ? "border-ink" : "border-line"}`}>
                    {v.color} / {v.size}
                    <span className="block text-2xl">{v.stock}</span>
                  </button>
                ))}
              </div>
              {selected && (
                <form onSubmit={adjust} className="mt-4 grid gap-3 md:grid-cols-3">
                  <Field label={`Sumar o restar (${selected.color} / ${selected.size})`}><input className={input} type="number" step="1" required placeholder="p. ej. 5 o -2" value={change} onChange={(e) => setChange(e.target.value)} /></Field>
                  <Field label="Motivo"><input className={input} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                  <button className={`${button} self-end`} disabled={busy}>Actualizar stock</button>
                </form>
              )}
              {feedback}
            </>
          ) : <p className="text-sm text-muted">Añade antes un producto.</p>}
        </Panel>
        <Panel title={`Alertas de stock (${alerts.length}) · 15 más urgentes`}>
          <DataTable
            head={["Producto", "Color", "Talla", "Stock"]}
            rows={alerts.slice(0, 15).map(({ p, v }) => ({ key: v.id, cells: [p.name, v.color, v.size, <Badge key="b" tone={stockTone[stockLevel(v.stock)]}>{v.stock}</Badge>] }))}
          />
        </Panel>
        <Panel title="Historial (últimos 30)">
          <DataTable
            head={["Fecha", "Producto", "Variante", "Cambio", "Motivo"]}
            rows={data.history.map((a) => ({ key: String(a.id), cells: [date(a.created_at), a.product_name, `${a.color} / ${a.size}`, a.change > 0 ? `+${a.change}` : a.change, a.reason] }))}
          />
        </Panel>
      </div>
    </>
  );
}
