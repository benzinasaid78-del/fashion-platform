import { Badge, Bars, Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getAdjustments, getOrders, getProducts } from "@/lib/repository";
import { date, money, orderTotal, stockLevel, totalStock } from "@/lib/utils";

export default async function Overview() {
  const [products, orders, adjustments] = await Promise.all([
    getProducts(DEMO_STORE_ID, { includeHidden: true }),
    getOrders(DEMO_STORE_ID),
    getAdjustments(DEMO_STORE_ID),
  ]);
  const valid = orders.filter((o) => o.status !== "cancelled");
  const variants = products.flatMap((p) => p.variants);
  const stats: [string, string | number][] = [
    ["Total products", products.length],
    ["Stock units", products.reduce((n, p) => n + totalStock(p), 0)],
    ["Low-stock variants", variants.filter((v) => stockLevel(v.stock) === "low").length],
    ["Out-of-stock variants", variants.filter((v) => stockLevel(v.stock) === "out").length],
    ["Total orders", orders.length],
    ["Sales (excl. cancelled)", money(valid.reduce((n, o) => n + orderTotal(o), 0))],
  ];

  const days = [...new Set(valid.map((o) => o.createdAt.slice(0, 10)))].sort();
  const sales = days.map((d) => ({ label: date(d), value: valid.filter((o) => o.createdAt.startsWith(d)).reduce((n, o) => n + orderTotal(o), 0) }));

  const sold = new Map<string, number>();
  valid.forEach((o) => o.lines.forEach((l) => sold.set(l.name, (sold.get(l.name) ?? 0) + l.quantity)));
  const best = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));

  return (
    <>
      <Title>Overview</Title>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <Panel key={label} title={label}><p className="font-display text-4xl">{value}</p></Panel>
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Sales by day"><Bars data={sales} format={(n) => money(n)} /></Panel>
        <Panel title="Best-selling products (units)"><Bars data={best} /></Panel>
        <Panel title="Recent orders">
          {orders.slice(0, 5).map((o) => (
            <p key={o.id} className="flex justify-between gap-3 border-b border-line py-2 text-sm">
              <span>{o.number} · {money(orderTotal(o))}</span><Badge>{o.status}</Badge>
            </p>
          ))}
        </Panel>
        <Panel title="Recent stock activity">
          {adjustments.map((a) => (
            <p key={a.id} className="border-b border-line py-2 text-sm">
              {a.productName} ({a.color} / {a.size}) {a.change > 0 ? "+" : ""}{a.change} · <span className="text-muted">{date(a.createdAt)}</span>
            </p>
          ))}
        </Panel>
      </div>
    </>
  );
}
