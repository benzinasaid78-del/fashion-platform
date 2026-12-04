import { Badge, DataTable, Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getOrders } from "@/lib/repository";
import { date, money, orderTotal } from "@/lib/utils";

export default async function OrdersPage() {
  const orders = await getOrders(DEMO_STORE_ID);
  return (
    <>
      <Title>Orders</Title>
      <Panel>
        <DataTable
          head={["Order", "Customer", "Items", "Total", "Date", "Status"]}
          rows={orders.map((o) => ({
            key: o.id,
            cells: [
              o.number,
              <span key="c">{o.customer.name}<br /><span className="text-muted">{o.customer.email} · {o.customer.city}</span></span>,
              <span key="l">{o.lines.map((l, i) => <span key={i} className="block">{l.quantity} × {l.name} ({l.color}, {l.size})</span>)}</span>,
              money(orderTotal(o)),
              date(o.createdAt),
              <Badge key="s" tone={o.status === "cancelled" ? "bad" : o.status === "pending" ? "warn" : "plain"}>{o.status}</Badge>,
            ],
          }))}
        />
      </Panel>
    </>
  );
}
