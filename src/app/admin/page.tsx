"use client";
import { unwrap, useAdmin, useLoad } from "@/components/admin/context";
import { loadProducts, units } from "@/components/admin/data";
import { Panel, State, Title } from "@/components/admin/ui";
import { date, stockLevel } from "@/lib/utils";

export default function Overview() {
  const { sb, store } = useAdmin();
  const { data, error } = useLoad(async () => ({
    products: await loadProducts(sb, store.id),
    history: unwrap<any[]>(await sb.from("stock_adjustments").select("*").eq("store_id", store.id).order("id", { ascending: false }).limit(8)),
  }));
  if (!data) return <State error={error} />;
  const variants = data.products.flatMap((p) => p.product_variants);
  const stats: [string, number][] = [
    ["Total products", data.products.length],
    ["Stock units", data.products.reduce((n, p) => n + units(p), 0)],
    ["Low-stock variants", variants.filter((v: any) => stockLevel(v.stock) === "low").length],
    ["Out-of-stock variants", variants.filter((v: any) => stockLevel(v.stock) === "out").length],
  ];
  return (
    <>
      <Title>Overview</Title>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => <Panel key={label} title={label}><p className="font-display text-4xl">{value}</p></Panel>)}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Orders and sales"><p className="text-sm text-muted">Orders, sales figures and best sellers arrive in Phase 3.</p></Panel>
        <Panel title="Recent stock activity">
          {data.history.length ? data.history.map((a) => (
            <p key={a.id} className="border-b border-line py-2 text-sm">
              {a.product_name} ({a.color} / {a.size}) {a.change > 0 ? "+" : ""}{a.change} · <span className="text-muted">{date(a.created_at)}</span>
            </p>
          )) : <p className="text-sm text-muted">No activity yet.</p>}
        </Panel>
      </div>
    </>
  );
}
