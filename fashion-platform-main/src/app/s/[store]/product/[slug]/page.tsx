import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contacts } from "@/lib/utils";
import { DarkZone, isShoes } from "@/components/store/dark-zone";
import { ProductGrid } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product-view";
import { getCategories, getProducts, getStoreBySlug } from "@/lib/repository";

// Gives WhatsApp and social networks a title, description and photo for shared links.
export async function generateMetadata({ params }: { params: Promise<{ store: string; slug: string }> }): Promise<Metadata> {
  const { store: storeSlug, slug } = await params;
  const store = await getStoreBySlug(storeSlug);
  const product = store ? (await getProducts(store.id)).find((p) => p.slug === slug) : undefined;
  if (!store || !product) return {};
  const title = `${product.name} · ${store.name}`;
  const description = product.description.slice(0, 150);
  return { title, description, openGraph: { title, description, images: product.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: { params: Promise<{ store: string; slug: string }> }) {
  const { store: storeSlug, slug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();
  const [products, categories] = await Promise.all([getProducts(store.id), getCategories(store.id)]);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const department = product.categoryId.split("-")[0];
  const related = products.filter((p) => p.id !== product.id && p.categoryId.startsWith(department)).slice(0, 4);

  const dark = isShoes(product.categoryId);
  const own = categories.find((c) => c.slug === product.categoryId);
  const top = categories.find((c) => c.id === own?.parentId);
  const eyebrow = [own?.name, top?.name].filter(Boolean).join(" · ");
  const page = (
    <div className="mx-auto max-w-none px-4 pt-6 lg:px-8 xl:px-12">
      <ProductView key={product.id} product={product} contact={contacts(store)} shoe={dark} eyebrow={eyebrow} />
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl">También te puede gustar</h2>
          <ProductGrid products={related} base={`/s/${store.slug}`} dark={dark} />
        </section>
      )}
    </div>
  );
  return dark ? <DarkZone>{page}</DarkZone> : page;
}
