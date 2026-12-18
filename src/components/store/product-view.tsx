"use client";
import { useRef, useState, type CSSProperties, type TouchEvent } from "react";
import type { Product } from "@/lib/types";
import { stockLevel } from "@/lib/utils";
import { ProductImage } from "./art";
import { Price } from "./product-card";

export function ProductView({ product, contact, shoe = false, eyebrow = "" }: { product: Product; contact: { whatsapp: string; phone: string; email: string }; shoe?: boolean; eyebrow?: string }) {
  // shoes, and any product with a single colour, start with that colour selected: its own photos show at once
  const [color, setColor] = useState(shoe || product.colors.length === 1 ? product.colors[0]?.name ?? "" : "");
  const [size, setSize] = useState("");
  const [image, setImage] = useState(0);

  // a colour with its own photos shows those, otherwise the general ones
  const own = product.colorImages?.[color];
  const photos = own && own.length ? own : product.images;
  const shade = product.colors.find((c) => c.name === color) ?? product.colors[0];
  // swipe the big photo left or right to change photo (vertical scrolling stays free)
  const touch = useRef<{ x: number; y: number } | null>(null);
  const go = (d: number) => setImage((i) => Math.max(0, Math.min(photos.length - 1, i + d)));
  const swipe = {
    onTouchStart: (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; },
    onTouchEnd: (e: TouchEvent) => {
      const t = touch.current;
      touch.current = null;
      if (!t || photos.length < 2) return;
      const dx = e.changedTouches[0].clientX - t.x;
      const dy = e.changedTouches[0].clientY - t.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
    },
  };
  const dots = photos.length > 1 && (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
      {photos.map((_, i) => (
        <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === image ? "w-5 bg-ink" : "w-1.5 bg-ink/30"}`} />
      ))}
    </div>
  );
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

  if (shoe) {
    const btn = "lux-link block w-full rounded-xl py-4 text-center text-sm font-semibold";
    return (
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:gap-12">
        <div>
          <div className="skeleton zone-card relative aspect-[5/4] md:aspect-auto md:h-[calc(100svh-21rem)] md:min-h-[340px] overflow-hidden [touch-action:pan-y]" {...swipe}>
            <ProductImage key={photos[image] ?? image} zoom={product.imageZoom?.[photos[image]]} src={photos[image]} imgClass="object-contain" shape={product.silhouette} color={shade.hex} label={`${product.name}, vista ${image + 1}`} tone={image} />
            {dots}
          </div>
          {photos.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {photos.map((src, i) => (
                <button key={src} ref={(el) => { if (el && image === i) el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }} onClick={() => setImage(i)} aria-label={`Ver foto ${i + 1}`} aria-pressed={image === i} className={`lux-link zone-card h-20 w-20 shrink-0 overflow-hidden border-2 sm:h-24 sm:w-24 ${image === i ? "border-ink" : "border-transparent"}`}>
                  <ProductImage zoom={product.imageZoom?.[src]} src={src} imgClass="object-contain" shape={product.silhouette} color={shade.hex} label="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="rise md:sticky md:top-32 md:self-start" style={{ "--d": "0.15s" } as CSSProperties}>
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">{eyebrow}</p>}
          <div className="mt-2 flex items-start justify-between gap-4">
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{product.name}</h1>
            <Price product={product} className="shrink-0 justify-end text-2xl font-bold" />
          </div>
          {product.brand && <p className="mt-1 text-sm text-muted">{product.brand}</p>}
          <p className="mt-4 leading-relaxed text-muted">{product.description}</p>

          <div className="mt-8 flex items-baseline justify-between">
            <p className="text-lg font-semibold">Color</p>
            <p className="text-muted">{color}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            {product.colors.map((c) => (
              <button key={c.name} onClick={() => { setColor(c.name); setSize(""); setImage(0); }} aria-label={c.name} aria-pressed={color === c.name} className={`lux-link h-11 w-11 rounded-full p-1 ${color === c.name ? "ring-2 ring-ink" : "ring-1 ring-line"}`}>
                <span className="block h-full w-full rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />
              </button>
            ))}
          </div>

          <p className="mt-8 text-lg font-semibold">Talla</p>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-4 xl:grid-cols-6">
            {product.sizes.map((s) => {
              const out = !product.variants.some((v) => v.size === s && (!color || v.color === color) && v.stock > 0);
              return (
                <button key={s} disabled={out} onClick={() => setSize(s)} aria-pressed={size === s} className={`lux-link h-12 rounded-xl border text-base ${size === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"} disabled:text-muted disabled:line-through disabled:opacity-40 disabled:hover:border-line`}>
                  {s}
                </button>
              );
            })}
          </div>

          <p className="mt-4 h-5 text-sm text-muted">
            {variant && { out: "Agotado", low: "Últimas unidades", ok: "Disponible" }[stockLevel(variant.stock)]}
          </p>
          <div className="mt-3 space-y-2">
            {whatsapp && <button onClick={openWhatsApp} className={`${btn} bg-ink text-paper hover:opacity-80`}>Consultar por WhatsApp</button>}
            {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className={`${btn} border border-ink hover:bg-ink hover:text-paper`}>Llamar a la tienda</a>}
            {email && <a href={`mailto:${email}?subject=${encodeURIComponent(`Consulta: ${product.name}`)}&body=${encodeURIComponent(question)}`} className={`${btn} border border-ink hover:bg-ink hover:text-paper`}>Preguntar por correo</a>}
            {!whatsapp && !phone && !email && <p className="text-sm text-muted">Visita la tienda para consultar este producto.</p>}
            <button onClick={share} className="w-full py-2 text-sm underline">Compartir producto</button>
            <p role="status" className="text-center text-sm text-muted">{shared}</p>
          </div>
          <p className="mt-4 border-t border-line pt-4 text-xs text-muted">Referencia: {product.sku}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div>
        <div className="skeleton zone-card relative aspect-[3/4] md:aspect-auto md:h-[calc(100svh-21rem)] md:min-h-[340px] overflow-hidden [touch-action:pan-y]" {...swipe}>
          <ProductImage key={photos[image] ?? image} zoom={product.imageZoom?.[photos[image]]} src={photos[image]} shape={product.silhouette} color={shade.hex} label={`${product.name}, vista ${image + 1}`} tone={image} />
          {dots}
        </div>
        {photos.length > 1 && (
          <div className="mt-2 grid grid-cols-4 gap-2 md:flex">
            {photos.map((src, i) => (
              <button key={src} onClick={() => setImage(i)} aria-label={`Ver foto ${i + 1}`} aria-pressed={image === i} className={`lux-link aspect-[3/4] border md:w-16 md:shrink-0 ${image === i ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}>
                <ProductImage smart zoom={product.imageZoom?.[src]} src={src} shape={product.silhouette} color={shade.hex} label="" />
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
            <button key={c.name} onClick={() => { setColor(c.name); setSize(""); setImage(0); }} aria-label={c.name} aria-pressed={color === c.name} className={`lux-link h-9 w-9 border p-0.5 ${color === c.name ? "border-ink" : "border-line"}`}>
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
