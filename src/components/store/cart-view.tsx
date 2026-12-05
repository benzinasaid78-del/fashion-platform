"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCart } from "@/lib/cart";
import { browserSupabase } from "@/lib/supabase";
import { money } from "@/lib/utils";

const fields = [
  ["name", "Nombre y apellidos", "text", "name", true],
  ["phone", "Teléfono", "tel", "tel", true],
  ["email", "Correo (opcional)", "email", "email", false],
  ["address", "Dirección", "text", "street-address", true],
  ["city", "Ciudad", "text", "address-level2", true],
  ["notes", "Notas (opcional)", "text", "off", false],
] as const;

export function CartView({ base, storeId }: { base: string; storeId: string }) {
  const { items, total, setQuantity, remove, clear } = useCart();
  const [customer, setCustomer] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [number, setNumber] = useState<number | null>(null);

  async function order(e: FormEvent) {
    e.preventDefault();
    const sb: any = browserSupabase();
    if (!sb) return setError("Los pedidos no están disponibles en la demostración.");
    setBusy(true);
    setError("");
    const result = await sb.rpc("place_order", {
      p_store: storeId,
      p_customer: customer,
      p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    });
    setBusy(false);
    if (result.error) return setError(result.error.message);
    setNumber(result.data);
    clear();
  }

  if (number)
    return (
      <div className="py-20 text-center" role="status">
        <p className="font-display text-4xl">¡Gracias! Pedido #{number}</p>
        <p className="mt-3 text-muted">La tienda se pondrá en contacto contigo para confirmarlo. No se ha realizado ningún pago.</p>
        <Link href={base} className="mt-6 inline-block underline">Volver a la tienda</Link>
      </div>
    );

  if (!items.length)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">Tu cesta está vacía.</p>
        <Link href={`${base}/all`} className="mt-6 inline-block bg-ink px-8 py-4 text-xs uppercase tracking-widest text-paper">Ver productos</Link>
      </div>
    );

  return (
    <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      <ul>
        {items.map((i) => (
          <li key={i.variantId} className="flex gap-4 border-b border-line py-5">
            <div className="flex-1">
              <Link href={`${base}/product/${i.slug}`}>{i.name}</Link>
              <p className="text-sm text-muted">{i.color} · {i.size} · {money(i.price)}</p>
              <div className="mt-3 flex items-center gap-3">
                <button onClick={() => setQuantity(i.variantId, i.quantity - 1)} disabled={i.quantity <= 1} aria-label="Menos" className="h-9 w-9 border border-line disabled:opacity-40">−</button>
                <span>{i.quantity}</span>
                <button onClick={() => setQuantity(i.variantId, i.quantity + 1)} disabled={i.quantity >= i.max} aria-label="Más" className="h-9 w-9 border border-line disabled:opacity-40">+</button>
                <button onClick={() => remove(i.variantId)} className="ml-3 text-sm underline">Quitar</button>
              </div>
            </div>
            <p>{money(i.price * i.quantity)}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={order} className="space-y-3 self-start border border-line bg-surface p-5">
        <p className="flex justify-between text-lg"><span>Total</span><span>{money(total)}</span></p>
        <p className="text-xs text-muted">Sin pago online. La tienda confirma el pedido, el precio final y el envío.</p>
        {fields.map(([key, label, type, auto, required]) => (
          <label key={key} className="block text-xs uppercase tracking-widest text-muted">
            {label}
            <input type={type} autoComplete={auto} required={required} value={customer[key] ?? ""} onChange={(e) => setCustomer({ ...customer, [key]: e.target.value })} className="mt-1 block w-full border border-line bg-paper p-2.5 text-base normal-case tracking-normal text-ink" />
          </label>
        ))}
        <p className="text-xs text-muted">Usaremos estos datos solo para gestionar tu pedido.</p>
        {error && <p role="alert" className="text-sm text-sale">{error}</p>}
        <button disabled={busy} className="w-full bg-ink py-4 text-xs uppercase tracking-[0.2em] text-paper disabled:opacity-40">{busy ? "Enviando…" : "Enviar pedido"}</button>
      </form>
    </div>
  );
}
