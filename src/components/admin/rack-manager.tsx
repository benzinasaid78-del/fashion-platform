"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { RACK_MAX, readRack } from "@/lib/rack";
import { money } from "@/lib/utils";
import { unwrap, useAction, useAdmin, useLoad } from "./context";
import { loadProducts } from "./data";
import { button, Field, ghost, input, Panel, State, Title } from "./ui";

/** Small photo of a product, or an empty box when it has none. */
function Thumb({ p }: { p: any }) {
  const src: string | undefined = p.images?.[0];
  return (
    <div className="h-16 w-12 shrink-0 overflow-hidden bg-[#efebe4]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" /> : null}
    </div>
  );
}

export function RackManager() {
  const { sb, store, reloadStore } = useAdmin();
  const { data, error } = useLoad(() => loadProducts(sb, store.id));
  const initial = readRack(store.settings?.rack);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [title, setTitle] = useState(initial.title);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [ids, setIds] = useState<string[]>(initial.productIds);
  const [query, setQuery] = useState("");
  const { busy, run, feedback } = useAction();

  if (!data) return <State error={error} />;

  // only active products can hang (the storefront only loads those); stale ids are dropped when saving
  const active = data.filter((p) => p.status === "active");
  const byId = new Map(active.map((p) => [p.id, p]));
  const chosen = ids.map((id) => byId.get(id)).filter(Boolean) as any[];
  const available = active.filter((p) => !ids.includes(p.id) && `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()));
  const full = chosen.length >= RACK_MAX;

  function move(i: number, d: -1 | 1) {
    const list = chosen.map((p) => p.id);
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setIds(list);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const productIds = chosen.map((p) => p.id);
      if (enabled && !productIds.length) throw new Error("Elige al menos una prenda para activar la percha.");
      // read the current settings first, so nothing saved elsewhere (Ajustes) is overwritten
      const fresh = unwrap<any>(await sb.from("stores").select("settings").eq("id", store.id).single());
      const rack = { enabled, title: title.trim(), subtitle: subtitle.trim(), productIds };
      unwrap(await sb.from("stores").update({ settings: { ...(fresh?.settings ?? {}), rack } }).eq("id", store.id));
      setIds(productIds);
      reloadStore();
    }, "Percha guardada. Los cambios aparecen en la portada en unos segundos.");
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <Title>Percha interactiva</Title>
      <p className="text-sm text-muted">Una percha con prendas reales en la portada. Al tocar una prenda, el visitante ve su nombre, su precio y un botón para abrir la ficha del producto.</p>

      <Panel title="Ajustes">
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            Mostrar la percha en la portada
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Título"><input className={input} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Texto breve (opcional)"><input className={input} value={subtitle} maxLength={120} onChange={(e) => setSubtitle(e.target.value)} /></Field>
          </div>
        </div>
      </Panel>

      <Panel title={`En la percha (${chosen.length}/${RACK_MAX}) · de izquierda a derecha`}>
        {chosen.length === 0 ? (
          <p className="text-sm text-muted">Todavía no hay prendas. Añádelas desde la lista de abajo.</p>
        ) : (
          <ul>
            {chosen.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 border-b border-line py-2 text-sm">
                <Thumb p={p} />
                <span className="min-w-0 flex-1">
                  {p.name}
                  <span className="block text-muted">{money(Number(p.sale_price ?? p.price), store.currency)}</span>
                  {!p.images?.length && <span className="block text-xs text-sale">Sin foto: se dibujará una ilustración.</span>}
                </span>
                <span className="inline-flex gap-1">
                  <button type="button" className={ghost} disabled={i === 0} aria-label="Mover a la izquierda" onClick={() => move(i, -1)}>←</button>
                  <button type="button" className={ghost} disabled={i === chosen.length - 1} aria-label="Mover a la derecha" onClick={() => move(i, 1)}>→</button>
                  <button type="button" className={ghost} onClick={() => setIds(chosen.map((x) => x.id).filter((id) => id !== p.id))}>Quitar</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">
          Para que cuelguen con naturalidad, usa fotos de la prenda sola. Al subir la foto en el producto, deja marcada la opción de ajustar la foto: quita el fondo blanco liso y deja la imagen transparente.
        </p>
      </Panel>

      <Panel title="Añadir productos activos">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar nombre o referencia" aria-label="Buscar productos" className="mb-3 w-full border border-line bg-paper px-3 py-2" />
        {full && <p className="mb-3 text-xs text-muted">La percha admite hasta {RACK_MAX} prendas.</p>}
        {available.length === 0 ? (
          <p className="text-sm text-muted">No hay más productos activos para añadir.</p>
        ) : (
          <ul className="max-h-96 overflow-auto">
            {available.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-b border-line py-2 text-sm">
                <Thumb p={p} />
                <span className="min-w-0 flex-1">{p.name}<span className="block text-muted">{p.sku}</span></span>
                <button type="button" className={ghost} disabled={full} onClick={() => setIds([...chosen.map((x) => x.id), p.id])}>+ Añadir</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {feedback}
      <div className="flex flex-wrap items-center gap-4">
        <button className={`${button} w-full md:w-auto`} disabled={busy}>{busy ? "Guardando…" : "Guardar percha"}</button>
        <Link href={`/s/${store.slug}`} className="text-xs uppercase tracking-widest underline">Ver tienda</Link>
      </div>
    </form>
  );
}
