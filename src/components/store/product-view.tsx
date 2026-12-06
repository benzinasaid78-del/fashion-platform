"use client";
import { useState, type CSSProperties } from "react";
import type { Product } from "@/lib/types";
import { stockLevel } from "@/lib/utils";
import { ProductImage } from "./art";
import { Price } from "./product-card";

export function ProductView({ product, contact }: { product: Product; contact: { whatsapp: string; phone: string; email: string } }) {
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [image, setImage] = useState(0);

  const shade = product.colors.find((c) => c.name === color) ?? product.colors[0];
  const variant = product.variants.find((v) => v.color === color && v.size === size);
  const question = [`Hola, quiero información sobre "${product.name}" (ref. ${product.sku})`, color && `color ${color}`, size && `talla ${size}`].filter(Boolean).join(", ") + ".";
  // placeholder demo contacts are never shown as real ones
  const { whatsapp, phone, email } = contact;
  const [shared, setShared] = useState("");
  const outline = "lux-link block w-full border border-ink py-3.5 text-center text-xs uppercase tracking-[0.2em] hover:bg-ink hover:text-paper";

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setShared("Enlace copiado.");
      }
    } catch {
      // the visitor closed the share sheet, or the browser blocked copying
    }
  }

  function openWhatsApp() {
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(`${question}\n${window.location.href}`)}`, "_blank", "noopener");
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="skeleton zone-card aspect-[3/4] overflow-hidden">
          <ProductImage key={product.images[image] ?? image} src={product.images[image]} shape={product.silhouette} color={shade.hex} label={`${product.name}, vista ${image + 1}`} tone={image} />
        </div>
        {product.images.length > 1 && (
          <div className="mt-2 grid grid-cols-4 gap-2">
            {product.images.map((src, i) => (
              <button key={src} onClick={() => setImage(i)} aria-label={`Ver foto ${i + 1}`} aria-pressed={image === i} className={`lux-link aspect-[3/4] border ${image === i ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}>
                <ProductImage src={src} shape={product.silhouette} color={shade.hex} label="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="rise md:sticky md:top-32 md:self-start" style={{ "--d": "0.15s" } as CSSProperties}>
        <p className="text-xs uppercase tracking-widest text-muted">{product.brand}</p>
        <h1 className="mt-1 font-display text-4xl">{product.name}</h1>
        <Price product={product} className="mt-3 text-lg" />
        <p className="mt-5 leading-relaxed text-muted">{product.description}</p>

        <p className="mt-8 text-xs uppercase tracking-widest">Color {color && `· ${color}`}</p>
        <div className="mt-3 flex gap-3">
          {product.colors.map((c) => (
            <button key={c.name} onClick={() => { setColor(c.name); setSize(""); }} aria-label={c.name} aria-pressed={color === c.name} className={`lux-link h-9 w-9 border p-0.5 ${color === c.name ? "border-ink" : "border-line"}`}>
              <span className="block h-full w-full" style={{ background: c.hex }} />
            </button>
          ))}
        </div>

        <p className="mt-6 text-xs uppercase tracking-widest">Talla</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.sizes.map((s) => {
            const out = !product.variants.some((v) => v.size === s && (!color || v.color === color) && v.stock > 0);
            return (
              <button key={s} disabled={out} onClick={() => setSize(s)} aria-pressed={size === s} className={`lux-link min-w-12 border px-3 py-2 text-sm ${size === s ? "border-ink bg-ink text-paper" : "border-line"} disabled:text-muted disabled:line-through disabled:opacity-50`}>
                {s}
              </button>
            );
          })}
        </div>

        <p className="mt-4 h-5 text-sm text-muted">
          {variant && { out: "Agotado", low: "Últimas unidades", ok: "Disponible" }[stockLevel(variant.stock)]}
        </p>
        <div className="mt-3 space-y-2">
          {whatsapp && <button onClick={openWhatsApp} className="lux-link w-full bg-ink py-4 text-xs uppercase tracking-[0.2em] text-paper hover:opacity-80">Consultar por WhatsApp</button>}
          {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className={outline}>Llamar a la tienda</a>}
          {email && <a href={`mailto:${email}?subject=${encodeURIComponent(`Consulta: ${product.name}`)}&body=${encodeURIComponent(question)}`} className={outline}>Preguntar por correo</a>}
          {!whatsapp && !phone && !email && <p className="text-sm text-muted">Visita la tienda para consultar este producto.</p>}
          <button onClick={share} className="w-full py-2 text-sm underline">Compartir producto</button>
          <p role="status" className="text-center text-sm text-muted">{shared}</p>
        </div>
        <p className="mt-4 border-t border-line pt-4 text-xs text-muted">Referencia: {product.sku}</p>
      </div>
    </div>
  );
}
