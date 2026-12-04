import { Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getCategories, getProducts } from "@/lib/repository";
import { categoryIds } from "@/lib/utils";

export default async function CategoriesPage() {
  const [categories, products] = await Promise.all([getCategories(DEMO_STORE_ID), getProducts(DEMO_STORE_ID, { includeHidden: true })]);
  const count = (id: string) => products.filter((p) => categoryIds(categories, id).includes(p.categoryId)).length;
  return (
    <>
      <Title>Categories</Title>
      <div className="grid gap-3 md:grid-cols-2">
        {categories.filter((c) => !c.parentId).map((parent) => (
          <Panel key={parent.id} title={`${parent.name} · ${count(parent.id)} products`}>
            {categories.filter((c) => c.parentId === parent.id).map((c) => (
              <p key={c.id} className="flex justify-between border-b border-line py-2 text-sm"><span>{c.name}</span><span className="text-muted">{count(c.id)}</span></p>
            ))}
          </Panel>
        ))}
      </div>
    </>
  );
}
