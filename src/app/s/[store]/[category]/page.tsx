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
    <div className={`mx-auto max-w-none px-4 lg:px-8 xl:px-12 ${dark ? "pt-6" : "pt-10"}`}>
      {!dark && <h1 className="font-display text-5xl">{title}</h1>}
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
  if (!dark) return page;
  return (
    <DarkZone>
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_72%_35%,#3b3b40_0%,#17171a_55%,#0b0b0c_100%)]">
        <div className="mx-auto grid min-h-[480px] max-w-none items-start px-5 py-14 sm:min-h-[520px] sm:items-center lg:px-8 xl:px-12">
          <div className="relative z-10 max-w-[62%] sm:max-w-md">
            <h1 className="font-display text-[2.6rem] font-bold leading-[1.05] sm:text-7xl">{title}</h1>
            <p className="mt-3 hidden max-w-xs text-muted sm:block">Pisadas con carácter. Descubre la colección.</p>
            <a href="#productos" className="lux-link mt-8 inline-flex items-center gap-3 rounded-full border-2 border-white/20 px-7 py-3.5 text-lg font-medium hover:border-white/60">Ver colección <span aria-hidden>→</span></a>
          </div>
        </div>
        {lead && (
          <>
            <span aria-hidden className="pointer-events-none absolute bottom-10 right-[-6%] h-8 w-[66%] rounded-full bg-black/60 blur-2xl md:right-[6%] md:w-[46%]" />
            <div className="pointer-events-none absolute bottom-6 right-[1%] aspect-[4/3] w-[58%] md:right-[4%] md:w-[50%]">
              <ProductImage eager src={lead.images[0]} imgClass="object-contain mix-blend-lighten drop-shadow-2xl" shape={lead.silhouette} color={lead.colors[0].hex} label={lead.name} />
            </div>
          </>
        )}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0b0b0c] to-transparent" />
      </section>
      {page}
    </DarkZone>
  );
}
