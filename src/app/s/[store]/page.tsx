import Link from "next/link";
import { notFound } from "next/navigation";
import { Art, ProductImage } from "@/components/store/art";
import { ProductGrid } from "@/components/store/product-card";
import { getCategories, getProducts, getStoreBySlug } from "@/lib/repository";
import type { Product } from "@/lib/types";
import { discount } from "@/lib/utils";

function Section({ title, href, products, base }: { title: string; href: string; products: Product[]; base: string }) {
  if (!products.length) return null;
  return (
    <section className="mx-auto mt-20 max-w-7xl px-4 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="font-display text-4xl">{title}</h2>
        <Link href={href} className="text-xs uppercase tracking-widest underline">View all</Link>
      </div>
      <ProductGrid products={products.slice(0, 4)} base={base} />
    </section>
  );
}

export default async function Home({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  const [products, categories] = await Promise.all([getProducts(store.id), getCategories(store.id)]);
  const base = `/s/${store.slug}`;

  return (
    <>
      <section className="grid bg-beige md:min-h-[75vh] md:grid-cols-2">
        <div className="order-2 flex flex-col justify-center px-6 py-12 md:order-1 lg:px-20">
          <p className="text-xs uppercase tracking-[0.3em]">{store.hero.eyebrow}</p>
          <h1 className="mt-4 font-display text-6xl leading-none lg:text-8xl">{store.hero.title}</h1>
          <p className="mt-6 max-w-sm text-muted">{store.hero.text}</p>
          <Link href={`${base}/${store.hero.categorySlug}`} className="mt-8 self-start bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper">{store.hero.cta}</Link>
        </div>
        <div className="order-1 h-[55vh] md:order-2 md:h-auto">
          <Art shape="jacket" color="#a98258" label="Campaign image placeholder" tone={1} />
        </div>
      </section>

      <section className="mx-auto mt-16 grid max-w-7xl grid-cols-2 gap-3 px-4 md:grid-cols-4 lg:px-8">
        {store.featuredCategorySlugs.map((slug, i) => {
          const category = categories.find((c) => c.slug === slug);
          const sample = products.find((p) => p.categoryId.startsWith(slug));
          return category && sample ? (
            <Link key={slug} href={`${base}/${slug}`} className="relative block aspect-[3/4]">
              <ProductImage src={sample.images[0]} shape={sample.silhouette} color={sample.colors[0].hex} label={category.name} tone={i} />
              <span className="absolute bottom-3 left-3 bg-surface px-4 py-2 text-xs uppercase tracking-widest">{category.name}</span>
            </Link>
          ) : null;
        })}
      </section>

      <Section title="New arrivals" href={`${base}/new`} base={base} products={products.filter((p) => p.isNew)} />
      <Section title="Featured" href={`${base}/all`} base={base} products={products.filter((p) => p.featured)} />

      <section className="mt-20 bg-ink px-6 py-20 text-center text-paper">
        <h2 className="font-display text-5xl">{store.promo.title}</h2>
        <p className="mt-3 opacity-80">{store.promo.text}</p>
        <Link href={`${base}/${store.promo.categorySlug}`} className="mt-8 inline-block border border-paper px-10 py-4 text-xs uppercase tracking-[0.2em]">Shop the sale</Link>
      </section>

      <Section title="Best sellers" href={`${base}/all`} base={base} products={products.filter((p) => p.unitsSold > 0).sort((a, b) => b.unitsSold - a.unitsSold)} />
      <Section title="Special offers" href={`${base}/sale`} base={base} products={products.filter((p) => discount(p) > 0)} />

      <section className="mx-auto mt-24 max-w-md px-4 text-center">
        <h2 className="font-display text-3xl">Newsletter</h2>
        <p className="mt-2 text-sm text-muted">Sign-up opens soon.</p>
        <div className="mt-5 flex">
          <input type="email" disabled placeholder="Your email" aria-label="Email" className="min-w-0 flex-1 border border-line bg-surface px-4 py-3 text-sm" />
          <button disabled className="bg-ink px-6 text-xs uppercase tracking-widest text-paper opacity-40">Subscribe</button>
        </div>
      </section>
    </>
  );
}
