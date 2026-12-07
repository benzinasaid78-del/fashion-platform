import Link from "next/link";
import type { Product } from "@/lib/types";
import { discount, finalPrice, money, totalStock } from "@/lib/utils";
import { ProductImage } from "./art";
import { Reveal } from "./reveal";

export function Price({ product, className = "" }: { product: Product; className?: string }) {
  const off = discount(product);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={off ? "text-sale" : ""}>{money(finalPrice(product))}</span>
      {off > 0 && (
        <>
          <s className="text-muted">{money(product.price)}</s>
          <span className="text-xs text-sale">−{off}%</span>
        </>
      )}
    </p>
  );
}

export function ProductCard({ product, base }: { product: Product; base: string }) {
  const soldOut = totalStock(product) === 0;
  const available = product.sizes.filter((s) => product.variants.some((v) => v.size === s && v.stock > 0));
  return (
    <Link href={`${base}/product/${product.slug}`} className="group block text-sm">
      <div className="skeleton relative aspect-[3/4] overflow-hidden">
        <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
          <ProductImage src={product.images[0]} shape={product.silhouette} color={product.colors[0].hex} label={product.name} />
          {product.images[1] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.images[1]} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 ease-out md:group-hover:opacity-100" />
          )}
        </div>
        {(soldOut || product.isNew) && (
          <span className="absolute left-2 top-2 bg-surface px-2 py-1 text-[10px] uppercase tracking-widest">{soldOut ? "Agotado" : "Nuevo"}</span>
        )}
      </div>
      <p className="mt-3">{product.name}</p>
      <Price product={product} />
      <div className="mt-2 flex gap-1.5">
        {product.colors.map((c) => (
          <span key={c.name} title={c.name} className="h-3 w-3 border border-ink/20" style={{ background: c.hex }} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{available.join(" · ") || "Sin tallas disponibles"}</p>
    </Link>
  );
}

/** Dark card: shoe on a soft floor shadow, then name (left) and price (right). */
export function ProductTile({ product, base }: { product: Product; base: string }) {
  const soldOut = totalStock(product) === 0;
  const off = discount(product);
  return (
    <Link href={`${base}/product/${product.slug}`} className="group block rounded-3xl border border-white/10 bg-gradient-to-b from-[#1a1a1d] to-[#121214] p-3 transition-colors duration-500 hover:border-white/25">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
        <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]">
          <ProductImage src={product.images[0]} imgClass="object-contain mix-blend-lighten" shape={product.silhouette} color={product.colors[0].hex} label={product.name} />
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-x-[14%] bottom-1.5 h-2.5 rounded-full bg-black/50 blur-md" />
        {(soldOut || product.isNew) && (
          <span className="absolute left-1 top-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] uppercase tracking-widest backdrop-blur">{soldOut ? "Agotado" : "Nuevo"}</span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 px-1 pb-1 font-bold uppercase leading-snug">
        <span className="min-w-0 text-[13px] sm:text-base">{product.name}</span>
        <span className="shrink-0 text-right text-[15px] sm:text-lg">
          <span className={off ? "text-sale" : ""}>{money(finalPrice(product))}</span>
          {off > 0 && <s className="block text-[11px] font-normal text-muted">{money(product.price)}</s>}
        </span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, base, dark = false }: { products: Product[]; base: string; dark?: boolean }) {
  return (
    <div className={dark ? "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4 2xl:grid-cols-5" : "grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 2xl:grid-cols-5"}>
      {products.map((p, i) => (
        <Reveal key={p.id} delay={(i % 4) * 90}>
          {dark ? <ProductTile product={p} base={base} /> : <ProductCard product={p} base={base} />}
        </Reveal>
      ))}
    </div>
  );
}
