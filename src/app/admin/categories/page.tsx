"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { Dropdown } from "@/components/store/dropdown";
import { categoryOptions, loadCategories, slugify } from "@/components/admin/data";
import { button, Field, input, Panel, PickField, State, Title } from "@/components/admin/ui";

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

  const iconBtn = "grid h-10 w-10 place-items-center border border-line text-base transition-colors hover:bg-ink hover:text-paper disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink";
  const row = (c: any, index: number, total: number, main: boolean) => (
    <div className={`flex items-center justify-between gap-3 py-2 ${main ? "" : "border-t border-line"}`}>
      <span className={`min-w-0 truncate ${main ? "font-display text-xl" : "text-sm"}`}>{c.name}</span>
      <span className="flex shrink-0 gap-1">
        <button className={iconBtn} aria-label="Subir" disabled={busy || index === 0} onClick={() => move(c, -1)}>↑</button>
        <button className={iconBtn} aria-label="Bajar" disabled={busy || index === total - 1} onClick={() => move(c, 1)}>↓</button>
        <button className={iconBtn} aria-label="Cambiar nombre" disabled={busy} onClick={() => rename(c)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
        </button>
        <button className={iconBtn} aria-label="Eliminar" disabled={busy} onClick={() => remove(c)}>✕</button>
      </span>
    </div>
  );

  return (
    <>
      <Title>Categorías</Title>
      <Panel title="Añadir categoría">
        <form onSubmit={create} className="grid gap-3 md:grid-cols-3">
          <Field label="Nombre"><input className={input} required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <PickField label="Dentro de">
            <Dropdown label="Dentro de" value={parent} onChange={setParent} options={[["", "Categoría principal"], ...categoryOptions(data, true).map(([v, l]) => [v, l] as [string, string])]} />
          </PickField>
          <button className={`${button} self-end`} disabled={busy}>Añadir</button>
        </form>
      </Panel>
      {feedback}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {children(null).map((c, i, all) => {
          const subs = children(c.id);
          return (
            <Panel key={c.id}>
              {row(c, i, all.length, true)}
              {subs.length > 0 && (
                <div className="ml-1 mt-1 border-l-2 border-line pl-3">
                  {subs.map((s, j) => <div key={s.id}>{row(s, j, subs.length, false)}</div>)}
                </div>
              )}
            </Panel>
          );
        })}
      </div>
    </>
  );
}
