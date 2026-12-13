import type { ReactNode } from "react";
import type { StockLevel } from "@/lib/utils";

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="mb-6 font-display text-4xl">{children}</h1>;
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 border border-line bg-surface p-4 lg:p-5">
      {title && <h2 className="mb-3 text-xs uppercase tracking-widest text-muted">{title}</h2>}
      {children}
    </section>
  );
}

export function Badge({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "warn" | "bad" }) {
  const tones = { plain: "bg-beige", warn: "bg-[#f3e2b8]", bad: "bg-[#f2d5d0] text-sale" };
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 text-xs capitalize ${tones[tone]}`}>{children}</span>;
}

export const stockTone: Record<StockLevel, "plain" | "warn" | "bad"> = { ok: "plain", low: "warn", out: "bad" };

/** Table on desktop, stacked cards on phones. */
export function DataTable({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  if (!rows.length) return <p className="py-10 text-center text-sm text-muted">Todavía no hay datos.</p>;
  return (
    <>
      <table className="hidden w-full text-left text-sm md:table">
        <thead>
          <tr>{head.map((h) => <th key={h} className="border-b border-line py-2 pr-3 text-xs font-normal uppercase tracking-widest text-muted">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>{r.cells.map((c, i) => <td key={i} className="border-b border-line py-3 pr-3 align-top">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <ul className="md:hidden">
        {rows.map((r) => (
          <li key={r.key} className="border-b border-line py-3 text-sm">
            {r.cells.map((c, i) => (
              <div key={i} className="flex justify-between gap-4 py-0.5">
                <span className="text-muted">{head[i]}</span>
                <span className="text-right">{c}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Bars({ data, format = String }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="text-sm">
          <div className="flex justify-between gap-3"><span>{d.label}</span><span className="text-muted">{format(d.value)}</span></div>
          <div className="mt-1 h-1.5 bg-beige"><div className="h-full bg-ink" style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export const input = "mt-1 block w-full border border-line bg-paper p-2.5 text-base normal-case tracking-normal text-ink";
export const button = "bg-ink px-5 py-3 text-xs uppercase tracking-widest text-paper disabled:opacity-40";
export const ghost = "border border-line px-3 py-2 text-xs uppercase tracking-widest disabled:opacity-30";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs uppercase tracking-widest text-muted">{label}{children}</label>;
}

/** Like Field, but for a custom dropdown: a <div>, so clicks inside the list are not forwarded to its button. */
export function PickField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="block text-xs uppercase tracking-widest text-muted">
      {label}
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function State({ error }: { error: string }) {
  return error ? <p role="alert" className="border border-sale p-4 text-sm text-sale">{error}</p> : <p role="status" className="text-muted">Cargando…</p>;
}
