"use client";
import Link from "next/link";
import { unwrap, useAdmin, useLoad } from "@/components/admin/context";
import { loadProducts, units } from "@/components/admin/data";
import { Bars, Panel, State, Title } from "@/components/admin/ui";
import { date, money, ORDER_STATUS, stockLevel } from "@/lib/utils";

const sum = (list: any[], get: (x: any) => number) => list.reduce((n, x) => n + get(x), 0);

export default function Overview() {
  const { sb, store } = useAdmin();
  const { data, error } = useLoad(async () => ({
    products: await loadProducts(sb, store.id),
    // Supabase returns at most 1000 rows
    orders: unwrap<any[]>(await sb.from("orders").select("*, order_items(*)").eq("store_id", store.id).order("created_at", { ascending: false }).limit(1000)),
    history: unwrap<any[]>(await sb.from("stock_adjustments").select("*").eq("store_id", store.id).order("id", { ascending: false }).limit(8)),
    subscribers: unwrap<any[]>(await sb.from("subscribers").select("email").eq("store_id", store.id).order("created_at", { ascending: false })),
  }));
  if (!data) return <State error={error} />;

  const variants = data.products.flatMap((p) => p.product_variants);
  const valid = data.orders.filter((o) => o.status !== "cancelled");
  const euro = (n: number) => money(n, store.currency);
  const stats: [string, string | number][] = [
    ["Productos", data.products.length],
    ["Unidades en stock", sum(data.products, units)],
    ["Variantes con poco stock", variants.filter((v: any) => stockLevel(v.stock) === "low").length],
    ["Variantes agotadas", variants.filter((v: any) => stockLevel(v.stock) === "out").length],
    ["Pedidos", data.orders.length],
    ["Ventas (sin anulados)", euro(sum(valid, (o) => Number(o.total)))],
  ];

  const days = [...new Set(valid.map((o) => date(o.created_at)))].slice(0, 14).reverse();
  const sales = days.map((d) => ({ label: d, value: sum(valid.filter((o) => date(o.created_at) === d), (o) => Number(o.total)) }));
  const sold = new Map<string, number>();
  valid.forEach((o) => o.order_items.forEach((i: any) => sold.set(i.name, (sold.get(i.name) ?? 0) + i.quantity)));
  const best = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));
  const byStatus = Object.entries(ORDER_STATUS).map(([k, label]) => ({ label, value: data.orders.filter((o) => o.status === k).length }));
  const none = <p className="text-sm text-muted">Todavía no hay datos.</p>;

  return (
    <>
      <Title>Resumen</Title>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([label, value]) => <Panel key={label} title={label}><p className="font-display text-4xl">{value}</p></Panel>)}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Ventas por día (14 últimos con ventas)">{sales.length ? <Bars data={sales} format={euro} /> : none}</Panel>
        <Panel title="Más vendidos (unidades)">{best.length ? <Bars data={best} /> : none}</Panel>
        <Panel title="Pedidos por estado"><Bars data={byStatus} /></Panel>
        <Panel title="Pedidos recientes">
          {data.orders.slice(0, 5).map((o) => (
            <p key={o.id} className="flex justify-between gap-3 border-b border-line py-2 text-sm"><span>#{o.number} · {o.name}</span><span>{euro(Number(o.total))}</span></p>
          ))}
          {data.orders.length ? <Link href="/admin/orders" className="mt-3 inline-block text-sm underline">Ver todos</Link> : none}
        </Panel>
        <Panel title="Actividad de stock">
          {data.history.length ? data.history.map((a) => (
            <p key={a.id} className="border-b border-line py-2 text-sm">{a.product_name} ({a.color} / {a.size}) {a.change > 0 ? "+" : ""}{a.change} · <span className="text-muted">{a.reason}</span></p>
          )) : none}
        </Panel>
        <Panel title={`Suscriptores del newsletter (${data.subscribers.length})`}>
          {data.subscribers.length ? <p className="max-h-60 select-all overflow-auto break-all text-sm">{data.subscribers.map((s) => s.email).join(", ")}</p> : none}
        </Panel>
      </div>
    </>
  );
}
