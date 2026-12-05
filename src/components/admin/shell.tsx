"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const nav = [
  ["Overview", "/admin"],
  ["Products", "/admin/products"],
  ["Inventory", "/admin/inventory"],
  ["Orders", "/admin/orders"],
  ["Categories", "/admin/categories"],
  ["Promotions", "/admin/promotions"],
  ["Settings", "/admin/settings"],
];

export function AdminShell({ storeName, storeHref, onSignOut, children }: { storeName: string; storeHref: string; onSignOut: () => void; children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-surface lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-4 lg:block">
          <p className="font-display text-2xl tracking-[0.25em]">{storeName}</p>
          <div className="flex gap-4 text-xs uppercase tracking-widest">
            <Link href={storeHref} className="underline">View store</Link>
            <button onClick={onSignOut} className="uppercase underline">Sign out</button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 lg:block">
          {nav.map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`block whitespace-nowrap px-3 py-2.5 text-sm ${path === href ? "bg-ink text-paper" : "hover:bg-beige"}`}>
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <main className="mx-auto max-w-6xl p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
