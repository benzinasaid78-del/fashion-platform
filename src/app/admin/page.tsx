"use client";
import { unwrap, useAdmin, useLoad } from "@/components/admin/context";
import { loadProducts, units } from "@/components/admin/data";
import { Panel, State, Title } from "@/components/admin/ui";
import { stockLevel } from "@/lib/utils";

export default function Overview() {
  const { sb, store } = useAdmin();
  const { data, error } = useLoad(async () => ({
    products: await loadProducts(sb, store.id),
    history: unwrap<any[]>(await sb.from("stock_adjustments").select("*").eq("store_id", store.id).order("id", { ascending: false }).limit(8)),
    subscribers: unwrap<any[]>(await sb.from("subscribers").select("email").eq("store_id", store.id).order("created_at", { ascending: false })),
  }));
  if (!data) return <State error={error} />;

  const variants = data.products.flatMap((p) => p.product_variants);
  const stats: [string, number][] = [
    ["Productos", data.products.length],
    ["Productos visibles", data.products.filter((p) => p.status === "active").length],
    ["Unidades en stock", data.products.reduce((n, p) => n + units(p), 0)],
    ["Variantes con poco stock", variants.filter((v: any) => stockLevel(v.stock) === "low").length],
    ["Variantes agotadas", variants.filter((v: any) => stockLevel(v.stock) === "out").length],
    ["Suscriptores", data.subscribers.length],
  ];
  const none = <p className="text-sm text-muted">Todavía no hay datos.</p>;

  return (
    <>
      <Title>Resumen</Title>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([label, value]) => <Panel key={label} title={label}><p className="font-display text-4xl">{value}</p></Panel>)}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Actividad de stock">
          {data.history.length ? data.history.map((a) => (
            <p key={a.id} className="border-b border-line py-2 text-sm">{a.product_name} ({a.color} / {a.size}) {a.change > 0 ? "+" : ""}{a.change} · <span className="text-muted">{a.reason}</span></p>
          )) : none}
        </Panel>
        <Panel title="Correos del newsletter">
          {data.subscribers.length ? <p className="max-h-60 select-all overflow-auto break-all text-sm">{data.subscribers.map((s) => s.email).join(", ")}</p> : none}
        </Panel>
      </div>
    </>
  );
}
