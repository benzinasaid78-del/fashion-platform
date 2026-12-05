"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCart } from "@/lib/cart";
import type { Category } from "@/lib/types";

export function Header({ name, logo, base, categories }: { logo?: string; name: string; base: string; categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { count } = useCart();
  const links = [
    ...categories.filter((c) => !c.parentId).map((c) => ({ label: c.name, href: `${base}/${c.slug}` })),
    { label: "Novedades", href: `${base}/new` },
    { label: "Rebajas", href: `${base}/sale` },
  ];

  function search(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`${base}/all?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
  }

  const searchForm = (
    <form onSubmit={search} role="search" className="flex border-b border-ink">
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" aria-label="Buscar productos" className="w-full min-w-0 bg-transparent py-1 text-sm outline-none" />
      <button className="text-xs uppercase tracking-widest">Ir</button>
    </form>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-4 lg:px-8">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="justify-self-start text-xs uppercase tracking-widest lg:invisible">
          {open ? "Cerrar" : "Menú"}
        </button>
        <Link href={base} onClick={() => setOpen(false)} className="font-display text-3xl tracking-[0.3em]">{logo ? <img src={logo} alt={name} className="h-9 max-w-[160px] object-contain" /> : name}</Link>
        <div className="flex items-center gap-6 justify-self-end">
          <div className="hidden w-48 lg:block">{searchForm}</div>
          <Link href={`${base}/cart`} className="text-xs uppercase tracking-widest">Cesta ({count})</Link>
        </div>
      </div>
      <nav className="hidden justify-center gap-8 pb-3 text-xs uppercase tracking-widest lg:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="border-b border-transparent hover:border-ink">{l.label}</Link>
        ))}
      </nav>
      {open && (
        <nav className="h-[calc(100dvh-65px)] overflow-y-auto border-t border-line px-4 py-4 lg:hidden">
          {searchForm}
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-4 font-display text-2xl">{l.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
