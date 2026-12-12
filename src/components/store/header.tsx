"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Category } from "@/lib/types";

export function Header({ name, logo, base, categories }: { logo?: string; name: string; base: string; categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [finder, setFinder] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const links = [
    ...categories.filter((c) => !c.parentId).map((c) => ({ label: c.name, href: `${base}/${c.slug}` })),
    { label: "Novedades", href: `${base}/new` },
    { label: "Rebajas", href: `${base}/sale` },
    { label: "Contacto", href: `${base}/contacto` },
  ];

  function search(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`${base}/all?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    setFinder(false);
  }

  const searchForm = (
    <form onSubmit={search} role="search" className="flex border-b border-ink">
      <input autoFocus={finder} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" aria-label="Buscar productos" className="w-full min-w-0 bg-transparent py-1 text-sm outline-none" />
      <button className="text-xs uppercase tracking-widest">Ir</button>
    </form>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto grid max-w-none grid-cols-[1fr_auto_1fr] items-center px-4 py-3 lg:px-8 lg:py-4 xl:px-12">
        <button onClick={() => { setOpen(!open); setFinder(false); }} aria-expanded={open} aria-label={open ? "Cerrar menú" : "Abrir menú"} className="-ml-2 flex h-10 w-10 items-center justify-center justify-self-start lg:invisible">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
          </svg>
        </button>
        <Link href={base} onClick={() => setOpen(false)} className="font-display text-3xl tracking-[0.3em]">{logo ? <img src={logo} alt={name} className="h-9 max-w-[160px] object-contain" /> : name}</Link>
        <div className="flex items-center gap-6 justify-self-end">
          <div className="hidden w-48 lg:block">{searchForm}</div>
          <button onClick={() => { setFinder(!finder); setOpen(false); }} aria-expanded={finder} aria-label="Buscar" className="-mr-2 flex h-10 w-10 items-center justify-center lg:hidden">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
            </svg>
          </button>
        </div>
      </div>
      <nav className="hidden justify-center gap-8 pb-3 text-xs uppercase tracking-widest lg:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="lux-link border-b border-transparent hover:border-ink hover:opacity-70">{l.label}</Link>
        ))}
      </nav>
      {finder && (
        <div className="menu-in border-t border-line px-4 py-3 lg:hidden">{searchForm}</div>
      )}
      {open && (
        <nav className="menu-in h-[calc(100dvh-65px)] overflow-y-auto border-t border-line px-4 py-4 lg:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-4 font-display text-2xl">{l.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
