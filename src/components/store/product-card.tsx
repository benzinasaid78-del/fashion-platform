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

/** Dark rounded card: photo, then name and price on one line. */
export function ProductTile({ product, base }: { product: Product; base: string }) {
  const soldOut = totalStock(product) === 0;
  return (
    <Link href={`${base}/product/${product.slug}`} className="group block rounded-2xl bg-surface p-2.5 transition-colors duration-500 hover:bg-[#1d1d1d] sm:p-3">
      <div className="skeleton relative aspect-square overflow-hidden rounded-xl">
        <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]">
          <ProductImage src={product.images[0]} shape={product.silhouette} color={product.colors[0].hex} label={product.name} />
        </div>
        {(soldOut || product.isNew) && (
          <span className="absolute left-2 top-2 rounded-full bg-paper/80 px-2.5 py-1 text-[10px] uppercase tracking-widest backdrop-blur">{soldOut ? "Agotado" : "Nuevo"}</span>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-0.5 px-1 pb-1 text-xs uppercase tracking-wide sm:flex-row sm:items-baseline sm:justify-between sm:gap-2 sm:text-sm">
        <span className="min-w-0 truncate">{product.name}</span>
        <Price product={product} className="shrink-0 sm:justify-end" />
      </div>
    </Link>
  );
}

export function ProductGrid({ products, base, dark = false }: { products: Product[]; base: string; dark?: boolean }) {
  return (
    <div className={dark ? "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4" : "grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5"}>
      {products.map((p, i) => (
        <Reveal key={p.id} delay={(i % 4) * 90}>
          {dark ? <ProductTile product={p} base={base} /> : <ProductCard product={p} base={base} />}
        </Reveal>
      ))}
    </div>
  );
}
