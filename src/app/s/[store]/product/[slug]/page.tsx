import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product-view";
import { getProducts, getStoreBySlug } from "@/lib/repository";

export default async function ProductPage({ params }: { params: Promise<{ store: string; slug: string }> }) {
  const { store: storeSlug, slug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();
  const products = await getProducts(store.id);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const department = product.categoryId.split("-")[0];
  const related = products.filter((p) => p.id !== product.id && p.categoryId.startsWith(department)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 lg:px-8">
      <ProductView key={product.id} product={product} contact={{ whatsapp: store.whatsapp ?? "", phone: store.phone, email: store.email }} />
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl">También te puede gustar</h2>
          <ProductGrid products={related} base={`/s/${store.slug}`} />
        </section>
      )}
    </div>
  );
}
