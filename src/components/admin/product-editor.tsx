"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin } from "./context";
import { categoryLabel, randomId, slugify } from "./data";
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
  const [colors, setColors] = useState<{ name: string; hex: string }[]>(
    product ? [...new Map<string, { name: string; hex: string }>(variants.map((v) => [v.color, { name: v.color, hex: v.color_hex }])).values()] : [{ name: "Negro", hex: "#1d1c1a" }],
  );
  const [sizeText, setSizeText] = useState(product ? [...new Set(variants.map((v) => v.size))].join(", ") : PRESETS[0]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const { busy, run, feedback } = useAction();

  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const sizes = [...new Set(sizeText.split(",").map((s) => s.trim()).filter(Boolean))];
  const named = colors.map((c) => ({ ...c, name: c.name.trim() })).filter((c) => c.name);
  const existing = (color: string, size: string) => variants.find((v) => v.color === color && v.size === size);
  const discount = Number(f.price) > 0 && f.sale_price !== "" ? Math.round((1 - Number(f.sale_price) / Number(f.price)) * 100) : 0;

  function upload(files: FileList | null) {
    if (!files?.length) return;
    run(async () => {
      for (const file of Array.from(files)) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error(`${file.name}: usa JPG, PNG o WebP.`);
        if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: supera 5 MB.`);
        const path = `${store.id}/${Date.now()}-${randomId()}.${file.type.split("/")[1]}`;
        const { error } = await sb.storage.from("product-images").upload(path, file);
        if (error) throw new Error(error.message);
        const url = sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
        setImages((list) => [...list, url]);
      }
    }, "Fotos subidas. Pulsa Guardar para conservarlas.");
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
          const units = Number(stock[key(c.name, size)] || 0);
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
          },
          p_variants: rows,
        }),
      );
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

      <Panel title="Fotos (la primera es la principal)">
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {images.map((src, i) => (
            <div key={src} className="text-center text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Foto ${i + 1}`} className="aspect-[3/4] w-full object-cover" />
              {i > 0 && <button type="button" className="mr-2 underline" onClick={() => setImages([src, ...images.filter((x) => x !== src)])}>Principal</button>}
              <button type="button" className="underline" onClick={() => setImages(images.filter((x) => x !== src))}>Quitar</button>
            </div>
          ))}
        </div>
        <input className="mt-3 text-sm" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      </Panel>

      <Panel title="Colores y tallas">
        {colors.map((c, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <input type="color" aria-label="Tono" value={c.hex} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-11 w-12" />
            <input aria-label="Nombre del color" placeholder="Nombre del color" value={c.name} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="min-w-0 flex-1 border border-line bg-paper p-2" />
            <button type="button" className={ghost} disabled={colors.length === 1} onClick={() => setColors(colors.filter((_, j) => j !== i))}>Quitar</button>
          </div>
        ))}
        <button type="button" className={ghost} onClick={() => setColors([...colors, { name: "", hex: "#cbb99c" }])}>+ Color</button>
        <div className="mt-5">
          <Field label="Tallas, separadas por comas"><input className={input} value={sizeText} onChange={(e) => setSizeText(e.target.value)} /></Field>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => <button type="button" key={p} className={ghost} onClick={() => setSizeText(p)}>{p.split(",")[0]}{p.includes(",") ? "…" : ""}</button>)}
          </div>
        </div>
      </Panel>

      <Panel title="Stock por combinación">
        <p className="mb-3 text-xs text-muted">Indica el stock inicial de las combinaciones nuevas. El stock existente se cambia en Inventario, para que quede registrado.</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {named.flatMap((c) =>
            sizes.map((size) => {
              const v = existing(c.name, size);
              return (
                <Field key={key(c.name, size)} label={`${c.name} / ${size}`}>
                  <input className={input} type="number" min="0" step="1" inputMode="numeric" placeholder="0" disabled={Boolean(v)} value={v ? v.stock : stock[key(c.name, size)] ?? ""} onChange={(e) => setStock({ ...stock, [key(c.name, size)]: e.target.value })} />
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
