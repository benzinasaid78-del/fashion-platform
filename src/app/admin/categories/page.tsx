"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { loadCategories, slugify } from "@/components/admin/data";
import { button, Field, ghost, input, Panel, State, Title } from "@/components/admin/ui";

export default function CategoriesPage() {
  const { sb, store } = useAdmin();
  const { data, error, reload } = useLoad(() => loadCategories(sb, store.id));
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const { busy, run, feedback } = useAction();
  if (!data) return <State error={error} />;

  const children = (id: string | null) => data.filter((c) => c.parent_id === id);
  const act = (action: () => Promise<unknown>, message: string) => run(async () => { await action(); reload(); }, message);

  async function create(e: FormEvent) {
    e.preventDefault();
    const base = data!.find((c) => c.id === parent);
    const slug = [base?.slug, slugify(name)].filter(Boolean).join("-");
    const ok = await act(async () => {
      if (!slugify(name)) throw new Error("Usa letras latinas o números.");
      if (["contacto", "privacidad", "aviso-legal", "all", "new", "sale", "cart", "product"].includes(slug)) throw new Error("Ese nombre está reservado. Usa otro.");
      unwrap(await sb.from("categories").insert({ store_id: store.id, parent_id: parent || null, name: name.trim(), slug, position: children(parent || null).length }));
    }, "Categoría añadida.");
    if (ok) setName("");
  }

  function rename(c: any) {
    const next = window.prompt("Nuevo nombre", c.name)?.trim();
    if (next) act(async () => unwrap(await sb.from("categories").update({ name: next }).eq("id", c.id)), "Nombre cambiado.");
  }

  function remove(c: any) {
    if (window.confirm(`¿Eliminar "${c.name}"?`)) act(async () => unwrap(await sb.from("categories").delete().eq("id", c.id)), "Eliminada.");
  }

  function move(c: any, step: number) {
    const list = [...children(c.parent_id)];
    const from = list.findIndex((x) => x.id === c.id);
    [list[from], list[from + step]] = [list[from + step], list[from]];
    act(async () => {
      for (const [position, x] of list.entries()) unwrap(await sb.from("categories").update({ position }).eq("id", x.id));
    }, "Orden actualizado.");
  }

  const row = (c: any, index: number, total: number) => (
    <div className="flex items-center justify-between gap-2 border-b border-line py-2 text-sm">
      <span>{c.name}</span>
      <span className="flex gap-1">
        <button className={ghost} aria-label="Subir" disabled={busy || index === 0} onClick={() => move(c, -1)}>↑</button>
        <button className={ghost} aria-label="Bajar" disabled={busy || index === total - 1} onClick={() => move(c, 1)}>↓</button>
        <button className={ghost} disabled={busy} onClick={() => rename(c)}>Editar</button>
        <button className={ghost} aria-label="Eliminar" disabled={busy} onClick={() => remove(c)}>✕</button>
      </span>
    </div>
  );

  return (
    <>
      <Title>Categorías</Title>
      <Panel title="Añadir categoría">
        <form onSubmit={create} className="grid gap-3 md:grid-cols-3">
          <Field label="Nombre"><input className={input} required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Dentro de">
            <select className={input} value={parent} onChange={(e) => setParent(e.target.value)}>
              <option value="">Categoría principal</option>
              {children(null).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <button className={`${button} self-end`} disabled={busy}>Añadir</button>
        </form>
      </Panel>
      {feedback}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {children(null).map((c, i, all) => (
          <Panel key={c.id}>
            <div className="font-medium">{row(c, i, all.length)}</div>
            <div className="pl-3">{children(c.id).map((s, j, subs) => <div key={s.id}>{row(s, j, subs.length)}</div>)}</div>
          </Panel>
        ))}
      </div>
    </>
  );
}
