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
          <ProductImage zoom={product.imageZoom?.[product.images[0]]} src={product.images[0]} shape={product.silhouette} color={product.colors[0].hex} label={product.name} />
          {product.images[1] && (
            <div className="absolute inset-0 bg-[#efebe4] opacity-0 transition-opacity duration-700 ease-out md:group-hover:opacity-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.images[1]} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain mix-blend-multiply" />
            </div>
          )}
        </div>
        {(soldOut || product.isNew) && (
          <span className="absolute left-2 top-2 bg-surface px-2 py-1 text-[10px] uppercase tracking-widest">{soldOut ? "Agotado" : "Nuevo"}</span>
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 min-h-[2.6rem] leading-snug">{product.name}</h3>
      <Price product={product} className="mt-1 font-semibold tabular-nums" />
      <div className="mt-2 flex gap-1.5">
        {product.colors.map((c) => (
          <span key={c.name} title={c.name} className="h-3 w-3 border border-ink/20" style={{ background: c.hex }} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{available.join(" · ") || "Sin tallas disponibles"}</p>
    </Link>
  );
}

/** Light-grey card: shoe on a soft panel, then name (left) and price (right). */
export function ProductTile({ product, base }: { product: Product; base: string }) {
  const soldOut = totalStock(product) === 0;
  const off = discount(product);
  return (
    <Link href={`${base}/product/${product.slug}`} className="group block">
      <div className="zone-card relative aspect-[5/4] overflow-hidden">
        <div className="h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]">
          <ProductImage zoom={product.imageZoom?.[product.images[0]]} src={product.images[0]} imgClass="object-contain" shape={product.silhouette} color={product.colors[0].hex} label={product.name} />
        </div>
        {(soldOut || product.isNew || off > 0) && (
          <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-paper">{soldOut ? "Agotado" : off > 0 ? `-${off}%` : "Nuevo"}</span>
        )}
      </div>
      <div className="mt-3 px-1">
        {/* name: at most two lines, and always the same height so every card lines up */}
        <h3 className="line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug">{product.name}</h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-base font-semibold tabular-nums">
          <span className={off ? "text-sale" : ""}>{money(finalPrice(product))}</span>
          {off > 0 && <s className="text-xs font-normal text-muted">{money(product.price)}</s>}
        </p>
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
