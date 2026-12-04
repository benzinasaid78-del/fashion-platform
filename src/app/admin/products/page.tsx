import { ProductTable } from "@/components/admin/product-table";
import { Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getCategories, getProducts } from "@/lib/repository";

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(DEMO_STORE_ID, { includeHidden: true }), getCategories(DEMO_STORE_ID)]);
  const names = Object.fromEntries(categories.map((c) => {
    const parent = categories.find((p) => p.id === c.parentId);
    return [c.id, parent ? `${parent.name} · ${c.name}` : c.name];
  }));
  return (
    <>
      <Title>Products</Title>
      <Panel><ProductTable products={products} categoryNames={names} /></Panel>
    </>
  );
}
