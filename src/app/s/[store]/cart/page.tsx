import { notFound } from "next/navigation";
import { CartView } from "@/components/store/cart-view";
import { getStoreBySlug } from "@/lib/repository";

export default async function CartPage({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10">
      <h1 className="mb-8 font-display text-5xl">Tu cesta</h1>
      <CartView storeId={store.id} base={`/s/${store.slug}`} />
    </div>
  );
}
