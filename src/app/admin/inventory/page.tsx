import { StockMatrix } from "@/components/admin/stock-matrix";
import { Badge, DataTable, Panel, stockTone, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getAdjustments, getProducts } from "@/lib/repository";
import { date, stockLevel } from "@/lib/utils";

export default async function InventoryPage() {
  const [products, adjustments] = await Promise.all([getProducts(DEMO_STORE_ID, { includeHidden: true }), getAdjustments(DEMO_STORE_ID)]);
  const alerts = products
    .flatMap((p) => p.variants.map((v) => ({ p, v })))
    .filter(({ v }) => stockLevel(v.stock) !== "ok")
    .sort((a, b) => a.v.stock - b.v.stock);
  return (
    <>
      <Title>Inventory</Title>
      <div className="space-y-3">
        <Panel title="Stock by color and size"><StockMatrix products={products} /></Panel>
        <Panel title={`Stock alerts (${alerts.length}) · showing the 15 most urgent`}>
          <DataTable
            head={["Product", "Color", "Size", "Stock"]}
            rows={alerts.slice(0, 15).map(({ p, v }) => ({ key: v.id, cells: [p.name, v.color, v.size, <Badge key="b" tone={stockTone[stockLevel(v.stock)]}>{v.stock}</Badge>] }))}
          />
        </Panel>
        <Panel title="Adjustment history">
          <DataTable
            head={["Date", "Product", "Variant", "Change", "Reason"]}
            rows={adjustments.map((a) => ({ key: a.id, cells: [date(a.createdAt), a.productName, `${a.color} / ${a.size}`, a.change > 0 ? `+${a.change}` : a.change, a.reason] }))}
          />
        </Panel>
      </div>
    </>
  );
}
