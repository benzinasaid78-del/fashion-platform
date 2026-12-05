"use client";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { finalPrice, stockLevel } from "@/lib/utils";
import { ProductImage } from "./art";
import { Price } from "./product-card";

export function ProductView({ product }: { product: Product }) {
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [image, setImage] = useState(0);
  const [message, setMessage] = useState("");
  const { add, items } = useCart();

  const shade = product.colors.find((c) => c.name === color) ?? product.colors[0];
  const variant = product.variants.find((v) => v.color === color && v.size === size);
  const inBag = items.find((i) => i.variantId === variant?.id)?.quantity ?? 0;

  function addToBag() {
    if (!color || !size) return setMessage("Elige un color y una talla.");
    if (!variant || variant.stock === 0) return setMessage("Esta combinación está agotada.");
    if (inBag >= Math.min(variant.stock, 10)) return setMessage("Ya tienes en la cesta todas las unidades disponibles.");
    add({ variantId: variant.id, slug: product.slug, name: product.name, color, size, price: finalPrice(product), max: Math.min(variant.stock, 10) });
    setMessage("Añadido a la cesta.");
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="aspect-[3/4]">
          <ProductImage src={product.images[image]} shape={product.silhouette} color={shade.hex} label={`${product.name}, vista ${image + 1}`} tone={image} />
        </div>
        {product.images.length > 1 && (
          <div className="mt-2 grid grid-cols-4 gap-2">
            {product.images.map((src, i) => (
              <button key={src} onClick={() => setImage(i)} aria-label={`Ver foto ${i + 1}`} aria-pressed={image === i} className={`aspect-[3/4] border ${image === i ? "border-ink" : "border-transparent"}`}>
                <ProductImage src={src} shape={product.silhouette} color={shade.hex} label="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="md:sticky md:top-32 md:self-start">
        <p className="text-xs uppercase tracking-widest text-muted">{product.brand}</p>
        <h1 className="mt-1 font-display text-4xl">{product.name}</h1>
        <Price product={product} className="mt-3 text-lg" />
        <p className="mt-5 leading-relaxed text-muted">{product.description}</p>

        <p className="mt-8 text-xs uppercase tracking-widest">Color {color && `· ${color}`}</p>
        <div className="mt-3 flex gap-3">
          {product.colors.map((c) => (
            <button key={c.name} onClick={() => { setColor(c.name); setMessage(""); }} aria-label={c.name} aria-pressed={color === c.name} className={`h-9 w-9 border p-0.5 ${color === c.name ? "border-ink" : "border-line"}`}>
              <span className="block h-full w-full" style={{ background: c.hex }} />
            </button>
          ))}
        </div>

        <p className="mt-6 text-xs uppercase tracking-widest">Talla</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.sizes.map((s) => {
            const out = !product.variants.some((v) => v.size === s && (!color || v.color === color) && v.stock > 0);
            return (
              <button key={s} disabled={out} onClick={() => { setSize(s); setMessage(""); }} aria-pressed={size === s} className={`min-w-12 border px-3 py-2 text-sm ${size === s ? "border-ink bg-ink text-paper" : "border-line"} disabled:text-muted disabled:line-through disabled:opacity-50`}>
                {s}
              </button>
            );
          })}
        </div>

        <p className="mt-4 h-5 text-sm text-muted">
          {variant && { out: "Agotado", low: `Solo quedan ${variant.stock}`, ok: "Disponible" }[stockLevel(variant.stock)]}
        </p>
        <button onClick={addToBag} className="mt-3 w-full bg-ink py-4 text-xs uppercase tracking-[0.2em] text-paper">Añadir a la cesta</button>
        <p className="mt-3 h-5 text-sm" role="status">{message}</p>
        <p className="mt-4 border-t border-line pt-4 text-xs text-muted">Referencia: {product.sku}</p>
      </div>
    </div>
  );
}
