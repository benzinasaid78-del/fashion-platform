import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/store/reveal";
import { Newsletter } from "@/components/store/newsletter";
import { CategoryTabs } from "@/components/store/category-tabs";
import { Listing } from "@/components/store/listing";
import { ClothingRack } from "@/components/store/clothing-rack";
import { ProductGrid } from "@/components/store/product-card";
import { getCategories, getProducts, getStoreBySlug } from "@/lib/repository";
import type { Product } from "@/lib/types";
import { discount } from "@/lib/utils";

function Section({ title, href, products, base }: { title: string; href: string; products: Product[]; base: string }) {
  if (!products.length) return null;
  return (
    <section className="mx-auto mt-20 max-w-none px-4 lg:px-8 xl:px-12">
      <Reveal className="mb-6 flex items-end justify-between">
        <h2 className="font-display text-4xl">{title}</h2>
        <Link href={href} className="lux-link text-xs uppercase tracking-widest underline underline-offset-4 hover:opacity-60">Ver todo</Link>
      </Reveal>
      <ProductGrid products={products.slice(0, 4)} base={base} />
    </section>
  );
}

export default async function Home({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  const [products, categories] = await Promise.all([getProducts(store.id), getCategories(store.id)]);
  const base = `/s/${store.slug}`;
  // products picked in Ajustes, in the owner's order; only active products reach this list
  const rack = store.rack?.enabled ? (store.rack.productIds ?? []).map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p) : [];

  const top = categories.filter((c) => !c.parentId).sort((a, b) => a.order - b.order);

  return (
    <>
      {/* the store opens on the category bar with the products right below it; the banner and the rest come after */}
      <div className="mx-auto max-w-none px-4 pt-2 lg:px-8 xl:px-12">
        <h1 className="sr-only">{store.name}</h1>
        <CategoryTabs tabs={[{ href: base, label: "Todo", active: true }, ...top.map((c) => ({ href: `${base}/${c.slug}`, label: c.name, active: false }))]} />
        <div id="productos" className="mt-4 scroll-mt-28">
          <Listing products={products} categories={categories} base={base} toolbar={false} />
        </div>
      </div>

      {rack.length > 0 && <ClothingRack title={store.rack?.title || "Selección de temporada"} products={rack} photos={store.rack?.photos ?? {}} sizes={store.rack?.sizes ?? {}} lifts={store.rack?.lifts ?? {}} rods={store.rack?.rods} hook={store.rack?.hook} wire={store.rack?.wire} sleeve={store.rack?.sleeve} parts={store.rack?.parts} shadow={store.rack?.shadow} base={base} />}

      <Section title="Novedades" href={`${base}/new`} base={base} products={products.filter((p) => p.isNew)} />
      <Section title="Destacados" href={`${base}/all`} base={base} products={products.filter((p) => p.featured)} />

      <section className="mt-20 bg-ink bg-cover bg-center px-6 py-20 text-center text-paper" style={store.promo.image ? { backgroundImage: `linear-gradient(#0008,#0008), url("${encodeURI(store.promo.image)}")` } : undefined}>
        <h2 className="font-display text-5xl">{store.promo.title}</h2>
        <p className="mt-3 opacity-80">{store.promo.text}</p>
        <Link href={`${base}/${store.promo.categorySlug}`} className="lux-link mt-8 inline-block border border-paper px-10 py-4 text-xs uppercase tracking-[0.2em] hover:bg-paper hover:text-ink">Ver ofertas</Link>
      </section>

      <Section title="Ofertas" href={`${base}/sale`} base={base} products={products.filter((p) => discount(p) > 0)} />

      <Newsletter storeId={store.id} />
    </>
  );
}
