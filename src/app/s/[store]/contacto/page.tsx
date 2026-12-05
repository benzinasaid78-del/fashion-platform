import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/repository";
import { contacts } from "@/lib/utils";

export default async function ContactPage({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  const c = contacts(store);
  const map = store.mapUrl?.startsWith("https://") ? store.mapUrl : c.address && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`;
  const button = "block border border-ink py-4 text-center text-xs uppercase tracking-[0.2em]";

  return (
    <div className="mx-auto max-w-xl px-4 pt-10">
      <h1 className="font-display text-5xl">Contacto</h1>
      <p className="mt-3 text-muted">Pregúntanos por tallas, colores o disponibilidad, o ven a visitarnos.</p>
      <div className="mt-8 space-y-6">
        {c.address && <section><h2 className="text-xs uppercase tracking-widest text-muted">Dirección</h2><p className="mt-1">{c.address}</p></section>}
        {store.hours && <section><h2 className="text-xs uppercase tracking-widest text-muted">Horario</h2><p className="mt-1 whitespace-pre-line">{store.hours}</p></section>}
        <div className="space-y-2">
          {c.whatsapp && <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className={`${button} bg-ink text-paper`}>WhatsApp</a>}
          {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className={button}>Llamar · {c.phone}</a>}
          {c.email && <a href={`mailto:${c.email}`} className={button}>Escribir un correo</a>}
          {map && <a href={map} target="_blank" rel="noopener noreferrer" className={button}>Cómo llegar</a>}
        </div>
        {!c.address && !c.whatsapp && !c.phone && !c.email && <p className="text-muted">La tienda todavía no ha publicado sus datos de contacto.</p>}
      </div>
    </div>
  );
}
