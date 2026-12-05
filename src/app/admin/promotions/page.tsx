"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { categoryLabel, loadCategories } from "@/components/admin/data";
import { Badge, button, DataTable, Field, ghost, input, Panel, State, Title } from "@/components/admin/ui";
import { date, today } from "@/lib/utils";

const empty = { name: "", percent: "20", category_id: "", starts_on: "", ends_on: "" };

export default function PromotionsPage() {
  const { sb, store } = useAdmin();
  const { data, error, reload } = useLoad(async () => ({
    promotions: unwrap<any[]>(await sb.from("promotions").select("*").eq("store_id", store.id).order("starts_on", { ascending: false })),
    categories: await loadCategories(sb, store.id),
  }));
  const [f, setF] = useState({ ...empty, starts_on: today(), ends_on: today() });
  const { busy, run, feedback } = useAction();
  if (!data) return <State error={error} />;

  const act = (action: () => Promise<unknown>, message: string) => run(async () => { await action(); reload(); }, message);

  async function create(e: FormEvent) {
    e.preventDefault();
    const ok = await act(async () => {
      if (f.ends_on < f.starts_on) throw new Error("La fecha final es anterior a la inicial.");
      unwrap(await sb.from("promotions").insert({ ...f, percent: Number(f.percent), category_id: f.category_id || null, store_id: store.id }));
    }, "Promoción creada.");
    if (ok) setF({ ...empty, starts_on: today(), ends_on: today() });
  }

  const state = (p: any) => (!p.active ? "En pausa" : today() < p.starts_on ? "Programada" : today() > p.ends_on ? "Terminada" : "En curso");

  return (
    <>
      <Title>Promociones</Title>
      <Panel title="Nueva promoción">
        <form onSubmit={create} className="grid gap-3 md:grid-cols-3">
          <Field label="Nombre"><input className={input} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Descuento %"><input className={input} type="number" min="1" max="90" step="1" required value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} /></Field>
          <Field label="Se aplica a">
            <select className={input} value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
              <option value="">Toda la tienda</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{categoryLabel(data.categories, c.id)}</option>)}
            </select>
          </Field>
          <Field label="Desde"><input className={input} type="date" required value={f.starts_on} onChange={(e) => setF({ ...f, starts_on: e.target.value })} /></Field>
          <Field label="Hasta (incluido)"><input className={input} type="date" required value={f.ends_on} onChange={(e) => setF({ ...f, ends_on: e.target.value })} /></Field>
          <button className={`${button} self-end`} disabled={busy}>Crear</button>
        </form>
        <p className="mt-3 text-xs text-muted">Los descuentos no se suman: se aplica el mejor precio. El precio rebajado de un producto se edita en Productos.</p>
      </Panel>
      {feedback}
      <div className="mt-3">
        <Panel>
          <DataTable
            head={["Nombre", "Descuento", "Se aplica a", "Fechas", "Estado", "Acciones"]}
            rows={data.promotions.map((p) => ({
              key: p.id,
              cells: [
                p.name,
                `${p.percent}%`,
                p.category_id ? categoryLabel(data.categories, p.category_id) : "Toda la tienda",
                `${date(p.starts_on)} – ${date(p.ends_on)}`,
                <Badge key="s">{state(p)}</Badge>,
                <span key="a" className="inline-flex gap-1">
                  <button className={ghost} disabled={busy} onClick={() => act(async () => unwrap(await sb.from("promotions").update({ active: !p.active }).eq("id", p.id)), "Actualizada.")}>{p.active ? "Pausar" : "Activar"}</button>
                  <button className={ghost} disabled={busy} onClick={() => window.confirm("¿Eliminar la promoción?") && act(async () => unwrap(await sb.from("promotions").delete().eq("id", p.id)), "Eliminada.")}>Eliminar</button>
                </span>,
              ],
            }))}
          />
        </Panel>
      </div>
    </>
  );
}
