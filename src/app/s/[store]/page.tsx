import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/store/art";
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
          <Listing products={products} categories={categories} base={base} />
        </div>
      </div>

      {store.hero.image ? (
        // The banner picture carries its own text, so there is no extra title or button; the whole picture links to the collection.
        <section className="mt-20 bg-beige">
          <h2 className="sr-only">{store.hero.title}</h2>
          <Link href={`${base}/${store.hero.categorySlug}`} aria-label={store.hero.cta || store.hero.title} className="block">
            {/* a separate picture for phones when the owner uploaded one; otherwise the same picture, centred */}
            <picture>
              {store.hero.mobileImage && <source media="(max-width: 639px)" srcSet={store.hero.mobileImage} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={store.hero.image}
                alt={`${store.hero.eyebrow} ${store.hero.title}`.trim()}
                fetchPriority="high"
                decoding="async"
                className={`rise w-full sm:aspect-[16/9] sm:max-h-[82vh] sm:object-cover sm:object-center ${store.hero.mobileImage ? "h-auto" : "aspect-[4/5] object-cover object-center"}`}
              />
            </picture>
          </Link>
        </section>
      ) : (
        <section className="mt-20 bg-beige">
          <div className="rise mx-auto flex min-h-[48vh] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center sm:py-24">
            <p className="text-xs uppercase tracking-[0.3em]">{store.hero.eyebrow}</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] sm:text-7xl lg:text-8xl">{store.hero.title}</h2>
            <p className="mt-6 max-w-md text-muted">{store.hero.text}</p>
            <Link href={`${base}/${store.hero.categorySlug}`} className="lux-link mt-9 bg-ink px-10 py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">{store.hero.cta}</Link>
          </div>
        </section>
      )}

      {rack.length > 0 && <ClothingRack title={store.rack?.title || "Selección de temporada"} products={rack} photos={store.rack?.photos ?? {}} base={base} />}

      <section className="mx-auto mt-16 grid max-w-none grid-cols-2 gap-3 px-4 md:grid-cols-4 lg:px-8 xl:px-12">
        {store.featuredCategorySlugs.map((slug, i) => {
          const category = categories.find((c) => c.slug === slug);
          const sample = products.find((p) => p.categoryId.startsWith(slug));
          return category && (category.image || sample) ? (
            <Reveal key={slug} delay={i * 90}>
              <Link href={`${base}/${slug}`} className="group relative block aspect-[3/4] overflow-hidden">
                <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                  <ProductImage src={category.image ?? sample?.images[0]} imgClass={category.image ? "object-cover" : ""} shape={sample?.silhouette ?? "tee"} color={sample?.colors[0].hex ?? "#cbb99c"} label={category.name} tone={i} />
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
