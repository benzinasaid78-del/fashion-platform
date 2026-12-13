import type { CSSProperties } from "react";
import type { Store } from "@/lib/types";

/** The messages: the owner's own lines, or (when none are written) opening hours, address and phone. */
function messages(store: Store): string[] {
  const own = (store.ticker?.text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (own.length) return own;
  const hours = (store.hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return [
    hours.length ? `Horario: ${hours.join(" · ")}` : "",
    store.address ? `Nos encontrarás en ${store.address}` : "",
    store.phone ? `Teléfono ${store.phone}` : "",
  ].filter(Boolean);
}

export function Ticker({ store }: { store: Store }) {
  if (store.ticker?.enabled === false) return null;
  const list = messages(store);
  if (!list.length) return null;
  // two identical halves, so moving the track by half its width loops without a visible jump
  // each half must be wider than the widest screen, so short messages are repeated until it is
  const width = list.reduce((n, m) => n + m.length * 9 + 100, 0);
  const shown = Array.from({ length: Math.max(1, Math.ceil(2000 / width)) }, () => list).flat();
  const half = (key: string) => (
    <ul key={key} className="flex shrink-0 items-center" aria-hidden={key === "b"}>
      {shown.map((m, i) => (
        <li key={i} className="flex items-center whitespace-nowrap px-6">
          {m}
          <span className="ml-12 opacity-40" aria-hidden="true">·</span>
        </li>
      ))}
    </ul>
  );
  const seconds = Math.max(30, Math.round((shown.reduce((n, m) => n + m.length, 0) * 9 + shown.length * 100) / 55));
  return (
    <div className="ticker overflow-hidden bg-ink py-2 text-[11px] uppercase tracking-[0.18em] text-paper" role="region" aria-label="Información de la tienda" style={{ "--ticker-time": `${seconds}s` } as CSSProperties}>
      <div className="ticker-track">
        {half("a")}
        {half("b")}
      </div>
    </div>
  );
}
