"use client";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/utils";

export function CartView({ base }: { base: string }) {
  const { items, total, setQuantity, remove } = useCart();

  if (!items.length)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">Your bag is empty.</p>
        <Link href={`${base}/all`} className="mt-6 inline-block bg-ink px-8 py-4 text-xs uppercase tracking-widest text-paper">Browse products</Link>
      </div>
    );

  return (
    <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
      <ul>
        {items.map((i) => (
          <li key={i.variantId} className="flex gap-4 border-b border-line py-5">
            <div className="flex-1">
              <Link href={`${base}/product/${i.slug}`}>{i.name}</Link>
              <p className="text-sm text-muted">{i.color} · {i.size} · {money(i.price)}</p>
              <div className="mt-3 flex items-center gap-3">
                <button onClick={() => setQuantity(i.variantId, i.quantity - 1)} disabled={i.quantity <= 1} aria-label="Decrease quantity" className="h-9 w-9 border border-line disabled:opacity-40">−</button>
                <span>{i.quantity}</span>
                <button onClick={() => setQuantity(i.variantId, i.quantity + 1)} disabled={i.quantity >= i.max} aria-label="Increase quantity" className="h-9 w-9 border border-line disabled:opacity-40">+</button>
                <button onClick={() => remove(i.variantId)} className="ml-3 text-sm underline">Remove</button>
              </div>
            </div>
            <p>{money(i.price * i.quantity)}</p>
          </li>
        ))}
      </ul>
      <div className="self-start border border-line bg-surface p-6">
        <p className="flex justify-between text-sm"><span>Subtotal</span><span>{money(total)}</span></p>
        <p className="mt-4 flex justify-between border-t border-line pt-4 text-lg"><span>Total</span><span>{money(total)}</span></p>
        <p className="mt-4 text-xs text-muted">Checkout is not available yet. No payment is taken.</p>
      </div>
    </div>
  );
}
