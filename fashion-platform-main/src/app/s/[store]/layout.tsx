import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contacts } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { Ticker } from "@/components/store/ticker";
import { getCategories, getStoreBySlug } from "@/lib/repository";

// Pages are cached for 30 s: fast for visitors, and changes from the dashboard appear within seconds.
export const revalidate = 30;

export async function generateMetadata({ params }: { params: Promise<{ store: string }> }): Promise<Metadata> {
  const store = await getStoreBySlug((await params).store);
  if (!store) return {};
  return { title: store.name, description: store.tagline, manifest: `/s/${store.slug}/manifest.webmanifest`, icons: { apple: `/s/${store.slug}/icon?s=192` }, appleWebApp: { capable: true, title: store.name, statusBarStyle: "default" }, openGraph: { title: store.name, description: store.tagline, images: store.hero.image ? [store.hero.image] : [] } };
}

export default async function StoreLayout({ children, params }: { children: ReactNode; params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  const categories = await getCategories(store.id);
  const base = `/s/${store.slug}`;
  const { whatsapp } = contacts(store);
  return (
    // the owner's brand colours override the design tokens
    <div className="store-root bg-paper text-ink" style={{ "--color-ink": store.colors.ink, "--color-paper": store.colors.paper, "--color-beige": store.colors.accent } as CSSProperties}>
      <Ticker store={store} />
      <Header logo={store.logo} name={store.name} base={base} categories={categories} />
      <main>{children}</main>
      <Footer store={store} base={base} categories={categories} />
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="fixed bottom-4 right-4 z-30 bg-ink px-5 py-3 text-xs uppercase tracking-widest text-paper shadow-md">WhatsApp</a>
      )}
    </div>
  );
}
