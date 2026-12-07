import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/store/art";
import { Reveal } from "@/components/store/reveal";
import { Newsletter } from "@/components/store/newsletter";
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

  return (
    <>
      <section className="grid bg-beige md:min-h-[75vh] md:grid-cols-2">
        <div className="rise order-2 flex flex-col justify-center px-6 py-12 md:order-1 lg:px-20">
          <p className="text-xs uppercase tracking-[0.3em]">{store.hero.eyebrow}</p>
          <h1 className="mt-4 font-display text-6xl leading-none lg:text-8xl">{store.hero.title}</h1>
          <p className="mt-6 max-w-sm text-muted">{store.hero.text}</p>
          <Link href={`${base}/${store.hero.categorySlug}`} className="lux-link mt-8 self-start bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">{store.hero.cta}</Link>
        </div>
        <div className="skeleton order-1 aspect-[4/5] max-md:landscape:aspect-[3/2] min-h-0 overflow-hidden md:order-2 md:aspect-auto md:overflow-visible">
          <ProductImage eager src={store.hero.image} imgClass="object-top md:object-center" shape="jacket" color="#a98258" label={store.hero.title} tone={1} />
        </div>
      </section>

      <section className="mx-auto mt-16 grid max-w-none grid-cols-2 gap-3 px-4 md:grid-cols-4 lg:px-8 xl:px-12">
        {store.featuredCategorySlugs.map((slug, i) => {
          const category = categories.find((c) => c.slug === slug);
          const sample = products.find((p) => p.categoryId.startsWith(slug));
          return category && sample ? (
            <Reveal key={slug} delay={i * 90}>
              <Link href={`${base}/${slug}`} className={`group relative block aspect-[3/4] overflow-hidden ${slug === "shoes" ? "bg-beige" : ""}`}>
                <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                  <ProductImage imgClass={slug === "shoes" ? "object-contain mix-blend-multiply p-2" : ""} src={sample.images[0]} shape={sample.silhouette} color={sample.colors[0].hex} label={category.name} tone={i} />
                </div>
                <span className="lux-link absolute bottom-3 left-3 bg-surface px-4 py-2 text-xs uppercase tracking-widest group-hover:bg-ink group-hover:text-paper">{category.name}</span>
              </Link>
            </Reveal>
          ) : null;
        })}
      </section>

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
