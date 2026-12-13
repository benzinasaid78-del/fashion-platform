"use client";
import { useState, type FormEvent } from "react";
import { browserSupabase } from "@/lib/supabase";

export function Newsletter({ storeId }: { storeId: string }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    const sb: any = browserSupabase();
    if (!sb) return setMessage("No disponible en la demostración.");
    const { error } = await sb.from("subscribers").insert({ store_id: storeId, email: email.trim().toLowerCase() });
    // 23505 = already subscribed
    if (error && error.code !== "23505") return setMessage("No se ha podido guardar. Revisa el correo.");
    setEmail("");
    setMessage("¡Gracias por suscribirte!");
  }

  return (
    <section className="mx-auto mt-24 max-w-md px-4 text-center">
      <h2 className="font-display text-3xl">Newsletter</h2>
      <p className="mt-2 text-sm text-muted">Déjanos tu correo para recibir novedades y ofertas.</p>
      <form onSubmit={subscribe} className="mt-5 flex">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" aria-label="Correo" className="min-w-0 flex-1 border border-line bg-surface px-4 py-3" />
        <button className="bg-ink px-5 text-xs uppercase tracking-widest text-paper">Apuntarme</button>
      </form>
      <p className="mt-2 text-xs text-muted">Al apuntarte aceptas la política de privacidad.</p>
      <p role="status" className="mt-2 h-5 text-sm">{message}</p>
    </section>
  );
}
