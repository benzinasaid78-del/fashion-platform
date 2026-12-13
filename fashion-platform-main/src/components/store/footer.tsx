import Link from "next/link";
import { InstallApp } from "@/components/pwa";
import type { Category, Store } from "@/lib/types";
import { contacts } from "@/lib/utils";

export function Footer({ store, base, categories }: { store: Store; base: string; categories: Category[] }) {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-none gap-10 px-4 py-14 text-sm md:grid-cols-3 lg:px-8 xl:px-12">
        <div>
          <p className="font-display text-3xl tracking-[0.3em]">{store.name}</p>
          <p className="mt-3 text-muted">{store.tagline}</p>
        </div>
        <ul className="space-y-2">
          {categories.filter((c) => !c.parentId).map((c) => (
            <li key={c.id}><Link href={`${base}/${c.slug}`}>{c.name}</Link></li>
          ))}
        </ul>
        <address className="space-y-2 not-italic text-muted">
          <p>{contacts(store).address}</p>
          <p>{contacts(store).phone}</p>
          <p>{contacts(store).email}</p>
          <p className="flex flex-wrap gap-4 underline">
            <Link href={`${base}/contacto`}>Contacto</Link>
            <Link href={`${base}/privacidad`}>Privacidad</Link>
            <Link href={`${base}/aviso-legal`}>Aviso legal</Link>
          </p>
          <p className="flex gap-4">
            {Object.entries(store.social).filter(([, url]) => url.startsWith("https://")).map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="capitalize underline">{name}</a>
            ))}
          </p>
        </address>
      </div>
      <InstallApp label="Instalar la app" className="pb-4 text-center text-xs uppercase tracking-widest" />
      <p className="border-t border-line py-4 text-center text-xs text-muted">Catálogo online. Consulta disponibilidad con la tienda.</p>
    </footer>
  );
}
