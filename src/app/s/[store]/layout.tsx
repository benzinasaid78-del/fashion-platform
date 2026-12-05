import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { CartProvider } from "@/lib/cart";
import { getCategories, getStoreBySlug } from "@/lib/repository";

// Always show the latest products and stock.
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children, params }: { children: ReactNode; params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  const categories = await getCategories(store.id);
  const base = `/s/${store.slug}`;
  return (
    <CartProvider storageKey={`cart-${store.slug}`}>
      {/* the owner's brand colours override the design tokens */}
      <div className="bg-paper text-ink" style={{ "--color-ink": store.colors.ink, "--color-paper": store.colors.paper, "--color-beige": store.colors.accent } as CSSProperties}>
      <Header logo={store.logo} name={store.name} base={base} categories={categories} />
      <main>{children}</main>
      <Footer store={store} base={base} categories={categories} />
      </div>
    </CartProvider>
  );
}
