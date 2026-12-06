import Link from "next/link";
import { notFound } from "next/navigation";
import { DarkZone, isShoes } from "@/components/store/dark-zone";
import { ProductImage } from "@/components/store/art";
import { Listing } from "@/components/store/listing";
import { getCategories, getProducts, getStoreBySlug } from "@/lib/repository";
import { categoryIds, discount } from "@/lib/utils";

interface Props {
  params: Promise<{ store: string; category: string }>;
  searchParams: Promise<{ q?: string }>;
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { store: storeSlug, category: slug } = await params;
  const q = (await searchParams).q?.trim() ?? "";
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();
  const [all, categories] = await Promise.all([getProducts(store.id), getCategories(store.id)]);
  const base = `/s/${store.slug}`;
  const category = categories.find((c) => c.slug === slug);
  if (!category && !["all", "new", "sale"].includes(slug)) notFound();

  const ids = category ? categoryIds(categories, category.id) : null;
  const needle = q.toLowerCase();
  const products = all.filter(
    (p) =>
      (!ids || ids.includes(p.categoryId)) &&
      (slug !== "new" || p.isNew) &&
      (slug !== "sale" || discount(p) > 0) &&
      (!needle || `${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(needle)),
  );

  const title = q ? `Resultados para “${q}”` : category?.name ?? { all: "Todos los productos", new: "Novedades", sale: "Rebajas" }[slug];
  const parentId = category?.parentId ?? category?.id;
  const subs = categories.filter((c) => parentId && c.parentId === parentId);

  const dark = isShoes(slug);
  const lead = products[0];
  const page = (
    <div className="mx-auto max-w-7xl px-4 pt-10 lg:px-8">
      {dark ? (
        <section className="grid grid-cols-[1.15fr_1fr] items-center gap-4 overflow-hidden rounded-3xl bg-surface p-5 sm:p-8 md:gap-10 md:p-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted sm:text-xs">{store.name}</p>
            <h1 className="mt-2 font-display text-4xl leading-tight sm:text-6xl">{title}</h1>
            <p className="mt-3 hidden max-w-sm text-muted sm:block">Pisadas con carácter. Descubre la colección.</p>
            <a href="#productos" className="lux-link mt-5 inline-flex items-center gap-2 rounded-full border border-ink px-5 py-2.5 text-sm hover:bg-ink hover:text-paper">Ver colección <span aria-hidden>→</span></a>
          </div>
          {lead && (
            <div className="skeleton aspect-square overflow-hidden rounded-2xl md:aspect-[16/10]">
              <ProductImage eager src={lead.images[0]} shape={lead.silhouette} color={lead.colors[0].hex} label={lead.name} />
            </div>
          )}
        </section>
      ) : (
        <h1 className="font-display text-5xl">{title}</h1>
      )}
      {subs.length > 0 && (
        <nav className="mt-5 flex gap-5 overflow-x-auto whitespace-nowrap pb-2 text-sm">
          <Link href={`${base}/${parentId}`} className={slug === parentId ? "underline" : "text-muted"}>Todo</Link>
          {subs.map((s) => (
            <Link key={s.id} href={`${base}/${s.slug}`} className={slug === s.slug ? "underline" : "text-muted"}>{s.name}</Link>
          ))}
        </nav>
      )}
      <div id="productos" className="mt-6 scroll-mt-28">
        {/* key resets filters when the listing changes */}
        <Listing key={`${slug}-${q}`} products={products} categories={categories} base={base} dark={dark} />
      </div>
    </div>
  );
  return dark ? <DarkZone>{page}</DarkZone> : page;
}
