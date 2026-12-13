import type { ReactNode } from "react";
import type { Store } from "@/lib/types";
import { contacts } from "@/lib/utils";

/** Shared frame for the legal templates. Owner data comes from Ajustes. */
export function LegalPage({ title, store, children }: { title: string; store: Store; children: ReactNode }) {
  const c = contacts(store);
  const pending = "[pendiente]";
  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 leading-relaxed">
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mt-4 border border-line bg-beige p-3 text-sm">Texto de plantilla. Debe revisarlo un profesional antes de usar la web con un comercio real.</p>
      <h2 className="mt-6 font-medium">Responsable</h2>
      <p>Titular: {store.legalName || pending}<br />NIF/CIF: {store.taxId || pending}<br />Domicilio: {c.address || pending}<br />Correo: {c.email || pending}</p>
      {children}
    </div>
  );
}
