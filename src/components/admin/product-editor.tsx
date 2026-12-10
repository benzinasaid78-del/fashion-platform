"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin } from "./context";
import { categoryLabel, randomId, refitImage, slugify, uploadImage } from "./data";
import { button, Field, ghost, input, Panel } from "./ui";

const SHAPES = ["tee", "shirt", "dress", "knit", "jacket", "trousers", "skirt", "shoe", "bag", "belt", "hat", "watch"];
const PRESETS = ["XS, S, M, L, XL, XXL", "36, 37, 38, 39, 40, 41, 42, 43, 44", "4Y, 6Y, 8Y, 10Y", "Talla única"];
const key = (color: string, size: string) => `${color}|${size}`;

/** product = null creates a new one. */
export function ProductEditor({ product, categories, onDone }: { product: any; categories: any[]; onDone: (saved: boolean) => void }) {
  const { sb, store } = useAdmin();
  const variants: any[] = product?.product_variants ?? [];
  const [f, setF] = useState({
    name: product?.name ?? "",
    brand: product?.brand ?? "",
    description: product?.description ?? "",
    sku: product?.sku ?? "",
    category_id: product?.category_id ?? "",
    price: String(product?.price ?? ""),
    sale_price: String(product?.sale_price ?? ""),
    status: product?.status ?? "draft",
    featured: Boolean(product?.featured),
    is_new: Boolean(product?.is_new),
    silhouette: product?.silhouette ?? "tee",
  });
  type Shade = { name: string; hex: string; images: string[] };
  const [colors, setColors] = useState<Shade[]>(
    product
      ? [...new Map<string, Shade>(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex, images: product.color_images?.[v.color] ?? [] }])).values()]
      : [{ name: "Negro", hex: "#1d1c1a", images: [] }],
  );
  const [sizeText, setSizeText] = useState(product ? [...new Set(variants.map((v) => v.size))].join(", ") : PRESETS[0]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  // zoom of each photo inside its frame (1 = normal); the preview below moves live with the slider
  const [zoom, setZoom] = useState<Record<string, number>>(product?.image_zoom ?? {});
  const zoomOf = (src: string) => zoom[src] ?? 1;
  const { busy, run, feedback } = useAction();
  // on by default: find the product, remove a plain white background and crop around it so it fills the frame
  const [cut, setCut] = useState(true);

  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const sizes = [...new Set(sizeText.split(",").map((s) => s.trim()).filter(Boolean))];
  const named = colors.map((c) => ({ ...c, name: c.name.trim() })).filter((c) => c.name);
  const existing = (color: string, size: string) => variants.find((v) => v.color === color && v.size === size);
  const discount = Number(f.price) > 0 && f.sale_price !== "" ? Math.round((1 - Number(f.sale_price) / Number(f.price)) * 100) : 0;

  // target: undefined = general photos, otherwise the index of a colour
  function upload(files: FileList | null, target?: number) {
    if (!files?.length) return;
    run(async () => {
      for (const file of Array.from(files)) {
        // resized and converted in the browser before uploading
        const url = await uploadImage(sb, store.id, file, { cutout: cut });
        if (target === undefined) setImages((list) => [...list, url]);
        else setColors((list) => list.map((c, j) => (j === target ? { ...c, images: [...c.images, url] } : c)));
      }
    }, "Fotos subidas. Pulsa Guardar para conservarlas.");
  }

  // fits the photos that were already uploaded; they are only replaced when you press Guardar
  function refitAll() {
    run(async () => {
      const cache = new Map<string, string>();
      const one = async (u: string) => {
        if (!cache.has(u)) cache.set(u, await refitImage(sb, store.id, u));
        return cache.get(u)!;
      };
      const g = await Promise.all(images.map(one));
      const cs = await Promise.all(colors.map(async (c) => ({ ...c, images: await Promise.all(c.images.map(one)) })));
      setImages(g);
      setColors(cs);
    }, "Fotos ajustadas. Pulsa Guardar para conservarlas.");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const ok = await run(async () => {
      if (!f.category_id) throw new Error("Elige una categoría.");
      if (!named.length || !sizes.length) throw new Error("Añade al menos un color y una talla.");
      if (new Set(named.map((c) => c.name.toLowerCase())).size !== named.length) throw new Error("Hay dos colores con el mismo nombre.");
      if (f.sale_price !== "" && Number(f.sale_price) >= Number(f.price)) throw new Error("El precio rebajado debe ser menor que el precio.");
      const rows = named.flatMap((c) =>
        sizes.map((size) => {
          const old = existing(c.name, size);
          const typed = stock[key(c.name, size)];
          const units = Number(typed === undefined || typed === "" ? (old ? old.stock : 0) : typed);
          if (!Number.isInteger(units) || units < 0) throw new Error("El stock debe ser un número entero, 0 o más.");
          return { color: c.name, color_hex: c.hex, size, stock: units };
        }),
      );
      const removed = variants.filter((v) => !rows.some((r) => r.color === v.color && r.size === v.size));
      if (removed.some((v) => v.stock > 0) && !window.confirm("Algunas combinaciones eliminadas tienen stock. ¿Borrarlas?")) throw new Error("No guardado.");
      unwrap(
        await sb.rpc("save_product", {
          p_store: store.id,
          p_id: product?.id ?? null,
          p: {
            ...f,
            name: f.name.trim(),
            sku: f.sku.trim(),
            price: Number(f.price),
            sale_price: f.sale_price === "" ? null : Number(f.sale_price),
            slug: `${slugify(f.name) || "product"}-${randomId()}`, // used only when creating
            images,
            image_zoom: Object.fromEntries(Object.entries(zoom).filter(([u, z]) => z !== 1 && (images.includes(u) || named.some((c) => c.images.includes(u))))),
            color_images: Object.fromEntries(named.filter((c) => c.images.length).map((c) => [c.name, c.images])),
          },
          p_variants: rows,
        }),
      );
      // stock of combinations that already existed is changed one by one, so every change is logged in Inventario
      for (const r of rows) {
        const old = existing(r.color, r.size);
        if (old && r.stock !== old.stock) {
          unwrap(await sb.rpc("adjust_stock", { p_variant: old.id, p_delta: r.stock - old.stock, p_reason: "Cambio desde la ficha del producto" }));
        }
      }
    }, "Guardado");
    if (ok) onDone(true);
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <button type="button" className={ghost} onClick={() => onDone(false)}>← Volver</button>
      <Panel title={product ? "Editar producto" : "Nuevo producto"}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nombre"><input className={input} required value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Referencia (SKU)"><input className={input} required value={f.sku} onChange={(e) => set({ sku: e.target.value })} /></Field>
          <Field label="Categoría">
            <select className={input} required value={f.category_id} onChange={(e) => set({ category_id: e.target.value })}>
              <option value="">Elegir…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{categoryLabel(categories, c.id)}</option>)}
            </select>
          </Field>
          <Field label="Marca"><input className={input} value={f.brand} onChange={(e) => set({ brand: e.target.value })} /></Field>
          <Field label={`Precio (${store.currency})`}><input className={input} type="number" min="0" step="0.01" required value={f.price} onChange={(e) => set({ price: e.target.value })} /></Field>
          <Field label={`Precio rebajado (opcional)${discount > 0 ? ` · −${discount}%` : ""}`}><input className={input} type="number" min="0" step="0.01" value={f.sale_price} onChange={(e) => set({ sale_price: e.target.value })} /></Field>
          <Field label="Estado">
            <select className={input} value={f.status} onChange={(e) => set({ status: e.target.value })}>
              <option value="draft">Borrador (oculto)</option>
              <option value="active">Activo (visible)</option>
              <option value="archived">Archivado (oculto)</option>
            </select>
          </Field>
          <Field label="Ilustración si no hay foto">
            <select className={input} value={f.silhouette} onChange={(e) => set({ silhouette: e.target.value })}>
              {SHAPES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Descripción"><textarea className={input} rows={4} value={f.description} onChange={(e) => set({ description: e.target.value })} /></Field>
        </div>
        <div className="mt-4 flex gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => set({ featured: e.target.checked })} />Destacado</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_new} onChange={(e) => set({ is_new: e.target.checked })} />Novedad</label>
        </div>
      </Panel>

      <Panel title="Fotos generales (la primera es la principal)">
        <p className="mb-3 text-xs text-muted">Se muestran en todos los colores que no tengan fotos propias. Las fotos de cada color se añaden más abajo, en "Colores y tallas".</p>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {images.map((src, i) => (
            <div key={src} className="text-center text-xs">
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#efebe4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" style={{ transform: `scale(${zoomOf(src)})` }} />
              </div>
              <label className="mt-1 block text-[10px] text-muted">
                Zoom {Math.round(zoomOf(src) * 100)}%
                <input type="range" min={50} max={160} step={5} value={Math.round(zoomOf(src) * 100)} className="w-full" onChange={(e) => setZoom({ ...zoom, [src]: Number(e.target.value) / 100 })} />
              </label>
              {i > 0 && <button type="button" className="mr-2 underline" onClick={() => setImages([src, ...images.filter((x) => x !== src)])}>Principal</button>}
              <button type="button" className="underline" onClick={() => setImages(images.filter((x) => x !== src))}>Quitar</button>
            </div>
          ))}
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={cut} onChange={(e) => setCut(e.target.checked)} />
          <span>Ajustar la foto automáticamente: detecta el producto, quita el fondo blanco liso y lo centra y agranda dentro del marco. Si la foto no tiene un fondo liso, se sube tal cual.</span>
        </label>
        <button type="button" className={`${ghost} mt-3`} disabled={busy || (!images.length && !colors.some((c) => c.images.length))} onClick={refitAll}>Ajustar las fotos ya subidas</button>
        <input className="mt-3 text-sm" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      </Panel>

      <Panel title="Colores y tallas">
        {colors.map((c, i) => (
          <div key={i} className="mb-4 border-b border-line pb-4">
            <div className="flex gap-2">
              <input type="color" aria-label="Tono" value={c.hex} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-11 w-12" />
              <input aria-label="Nombre del color" placeholder="Nombre del color" value={c.name} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="min-w-0 flex-1 border border-line bg-paper p-2" />
              <button type="button" className={ghost} disabled={colors.length === 1} onClick={() => setColors(colors.filter((_, j) => j !== i))}>Quitar</button>
            </div>
            <p className="mt-3 text-xs text-muted">Fotos de {c.name.trim() || "este color"} (si no hay, se usan las generales)</p>
            {c.images.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-6">
                {c.images.map((src, k) => (
                  <div key={src} className="text-center text-xs">
                    <div className="aspect-[3/4] w-full overflow-hidden bg-[#efebe4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" style={{ transform: `scale(${zoomOf(src)})` }} />
                    </div>
                    <label className="mt-1 block text-[10px] text-muted">
                      Zoom {Math.round(zoomOf(src) * 100)}%
                      <input type="range" min={50} max={160} step={5} value={Math.round(zoomOf(src) * 100)} className="w-full" onChange={(e) => setZoom({ ...zoom, [src]: Number(e.target.value) / 100 })} />
                    </label>
                    {k > 0 && <button type="button" className="mr-2 underline" onClick={() => setColors(colors.map((x, j) => (j === i ? { ...x, images: [src, ...x.images.filter((y) => y !== src)] } : x)))}>Principal</button>}
                    <button type="button" className="underline" onClick={() => setColors(colors.map((x, j) => (j === i ? { ...x, images: x.images.filter((y) => y !== src) } : x)))}>Quitar</button>
                  </div>
                ))}
              </div>
            )}
            <input className="mt-2 text-sm" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(ev) => { upload(ev.target.files, i); ev.target.value = ""; }} />
          </div>
        ))}
        <button type="button" className={ghost} onClick={() => setColors([...colors, { name: "", hex: "#cbb99c", images: [] }])}>+ Color</button>
        <div className="mt-5">
          <Field label="Tallas, separadas por comas"><input className={input} value={sizeText} onChange={(e) => setSizeText(e.target.value)} /></Field>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => <button type="button" key={p} className={ghost} onClick={() => setSizeText(p)}>{p.split(",")[0]}{p.includes(",") ? "…" : ""}</button>)}
          </div>
        </div>
      </Panel>

      <Panel title="Stock por combinación">
        <p className="mb-3 text-xs text-muted">Escribe las unidades de cada combinación. Los cambios de stock quedan registrados en el historial de Inventario.</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {named.flatMap((c) =>
            sizes.map((size) => {
              const v = existing(c.name, size);
              return (
                <Field key={key(c.name, size)} label={`${c.name} / ${size}`}>
                  <input className={input} type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={stock[key(c.name, size)] ?? (v ? String(v.stock) : "")} onChange={(e) => setStock({ ...stock, [key(c.name, size)]: e.target.value })} />
                </Field>
              );
            }),
          )}
        </div>
      </Panel>
      {feedback}
      <button className={`${button} w-full md:w-auto`} disabled={busy}>{busy ? "Espera…" : "Guardar producto"}</button>
    </form>
  );
}
