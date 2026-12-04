import { CartView } from "@/components/store/cart-view";

export default async function CartPage({ params }: { params: Promise<{ store: string }> }) {
  const { store } = await params;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10">
      <h1 className="mb-8 font-display text-5xl">Your bag</h1>
      <CartView base={`/s/${store}`} />
    </div>
  );
}
