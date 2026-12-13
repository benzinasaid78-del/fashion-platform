"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { loadCategories, loadProducts, uploadImage } from "@/components/admin/data";
import { RackPanel, type RackSettings } from "@/components/admin/rack-panel";
import { Dropdown } from "@/components/store/dropdown";
import { button, Field, ghost, input, Panel, PickField, State, Title } from "@/components/admin/ui";
import { stores } from "@/lib/sample-data";

const defaults = stores[0];

export default function SettingsPage() {
  const { sb, store, email, reloadStore } = useAdmin();
  const s = store.settings ?? {};
  const [name, setName] = useState(store.name);
  const [f, setF] = useState({
    tagline: s.tagline ?? defaults.tagline,
    logo: s.logo ?? "",
    email: s.email ?? "",
    phone: s.phone ?? "",
    whatsapp: s.whatsapp ?? "",
    address: s.address ?? "",
    hours: s.hours ?? "",
    mapUrl: s.mapUrl ?? "",
    legalName: s.legalName ?? "",
    taxId: s.taxId ?? "",
    social: { ...defaults.social, ...s.social },
    colors: { ...defaults.colors, ...s.colors },
    hero: { image: "", mobileImage: "", ...defaults.hero, ...s.hero },
    promo: { image: "", ...defaults.promo, ...s.promo },
    rack: { enabled: false, title: "Selección de temporada", productIds: [], ...s.rack } as RackSettings,
    ticker: { enabled: true, text: "", ...s.ticker } as { enabled: boolean; text: string },
    featuredCategorySlugs: (s.featuredCategorySlugs ?? defaults.featuredCategorySlugs) as string[],
  });
  const categories = useLoad(() => loadCategories(sb, store.id));
  const products = useLoad(() => loadProducts(sb, store.id));
  const [password, setPassword] = useState("");
  const info = useAction();
  const account = useAction();

  if (!categories.data || !products.data) return <State error={categories.error ?? products.error} />;
  const main = categories.data.filter((c) => !c.parent_id);

  function save(e: FormEvent) {
    e.preventDefault();
    info.run(async () => {
      if (Object.values(f.social).some((u) => u && !String(u).startsWith("https://"))) throw new Error("Las redes sociales deben empezar por https://");
      if (f.mapUrl && !f.mapUrl.startsWith("https://")) throw new Error("El enlace del mapa debe empezar por https://");
      unwrap(await sb.from("stores").update({ name: name.trim(), settings: { ...s, ...f } }).eq("id", store.id));
      reloadStore();
    }, "Tienda guardada.");
  }

  const text = (label: string, value: string, onChange: (v: string) => void, type = "text") => (
    <Field label={label}><input className={input} type={type} value={value} onChange={(e) => onChange(e.target.value)} /></Field>
  );

  const image = (label: string, url: string, onChange: (url: string) => void) => (
    <div className="text-sm">
      <p className="text-xs uppercase tracking-widest text-muted">{label}</p>
      {url && (
        <div className="my-2 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="h-20 max-w-40 object-contain" />
          <button type="button" className={ghost} onClick={() => onChange("")}>Quitar</button>
        </div>
      )}
      <input className="mt-1 block w-full max-w-full" type="file" accept="image/jpeg,image/png,image/webp" disabled={info.busy} onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) info.run(async () => onChange(await uploadImage(sb, store.id, file)), "Imagen subida. Pulsa Guardar.");
        e.target.value = "";
      }} />
    </div>
  );

  const banner = (key: "hero" | "promo", title: string) => (
    <Panel title={title}>
      <div className="space-y-3">
        {text("Título", f[key].title, (v) => setF((o) => ({ ...o, [key]: { ...o[key], title: v } })))}
        {text("Texto", f[key].text, (v) => setF((o) => ({ ...o, [key]: { ...o[key], text: v } })))}
        <PickField label="Lleva a">
          <Dropdown label="Lleva a" value={f[key].categorySlug} onChange={(v) => setF((o) => ({ ...o, [key]: { ...o[key], categorySlug: v } }))} options={[["all", "Todos los productos"], ["new", "Novedades"], ["sale", "Rebajas"], ...main.map((c) => [c.slug, c.name] as [string, string])]} />
        </PickField>
        {key === "hero" && text("Antetítulo", f.hero.eyebrow, (v) => setF((o) => ({ ...o, hero: { ...o.hero, eyebrow: v } })))}
        {key === "hero" && text("Texto del botón", f.hero.cta, (v) => setF((o) => ({ ...o, hero: { ...o.hero, cta: v } })))}
        {key === "hero" && image("Imagen del banner para móvil (vertical 4:5, p. ej. 1080×1350; opcional)", f.hero.mobileImage ?? "", (url) => setF((o) => ({ ...o, hero: { ...o.hero, mobileImage: url } })))}
        {image(key === "hero" ? "Imagen del banner para ordenador (horizontal 16:9; con su texto incluido, sustituye al título y al botón)" : "Imagen", f[key].image ?? "", (url) => setF((o) => ({ ...o, [key]: { ...o[key], image: url } })))}
      </div>
    </Panel>
  );

  return (
    <>
      <Title>Ajustes</Title>
      <form onSubmit={save}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Panel title="Tienda">
            <div className="space-y-3">
              <Field label="Nombre"><input className={input} required value={name} onChange={(e) => setName(e.target.value)} /></Field>
              {text("Lema", f.tagline, (v) => setF((o) => ({ ...o, tagline: v })))}
              {image("Logo", f.logo, (url) => setF((o) => ({ ...o, logo: url })))}
              {(["ink", "paper", "accent"] as const).map((k) => (
                <label key={k} className="flex items-center justify-between text-sm">
                  {{ ink: "Color del texto", paper: "Color de fondo", accent: "Color secundario" }[k]}
                  <input type="color" value={f.colors[k]} onChange={(e) => setF((o) => ({ ...o, colors: { ...o.colors, [k]: e.target.value } }))} className="h-10 w-16" />
                </label>
              ))}
              <button type="button" className={ghost} onClick={() => setF((o) => ({ ...o, colors: defaults.colors }))}>Colores originales</button>
            </div>
          </Panel>
          <Panel title="Contacto y redes">
            <div className="space-y-3">
              {text("Correo", f.email, (v) => setF((o) => ({ ...o, email: v })), "email")}
              {text("Teléfono", f.phone, (v) => setF((o) => ({ ...o, phone: v })), "tel")}
              {text("WhatsApp para consultas (con prefijo, p. ej. 34612345678)", f.whatsapp, (v) => setF((o) => ({ ...o, whatsapp: v })), "tel")}
              {text("Dirección", f.address, (v) => setF((o) => ({ ...o, address: v })))}
              {(["instagram", "facebook", "tiktok"] as const).map((k) => (
                <div key={k}>{text(`${k} (https://…)`, f.social[k], (v) => setF((o) => ({ ...o, social: { ...o.social, [k]: v.trim() } })), "url")}</div>
              ))}
            </div>
          </Panel>
          <Panel title="Horario, mapa y datos legales">
            <div className="space-y-3">
              <Field label="Horario"><textarea className={input} rows={4} placeholder={"Lunes a viernes: 10:00 - 20:00\nSábado: 10:00 - 14:00"} value={f.hours} onChange={(e) => setF((o) => ({ ...o, hours: e.target.value }))} /></Field>
              {text("Enlace de Google Maps (opcional)", f.mapUrl, (v) => setF((o) => ({ ...o, mapUrl: v.trim() })), "url")}
              {text("Titular o razón social", f.legalName, (v) => setF((o) => ({ ...o, legalName: v })))}
              {text("NIF / CIF", f.taxId, (v) => setF((o) => ({ ...o, taxId: v })))}
            </div>
          </Panel>
          <Panel title="Barra de información (arriba)">
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.ticker.enabled} onChange={(e) => setF((o) => ({ ...o, ticker: { ...o.ticker, enabled: e.target.checked } }))} />Mostrar la barra en movimiento</label>
              <Field label="Mensajes (uno por línea)"><textarea className={input} rows={4} placeholder={"Envío gratis a partir de 50 €\nLunes a sábado: 10:00 - 20:00"} value={f.ticker.text} onChange={(e) => setF((o) => ({ ...o, ticker: { ...o.ticker, text: e.target.value } }))} /></Field>
              <p className="text-xs text-muted">Si lo dejas vacío, la barra usa el horario, la dirección y el teléfono de arriba.</p>
            </div>
          </Panel>
          {banner("promo", "Banner de promoción")}
          <div className="md:col-span-2">
            <RackPanel value={f.rack} onChange={(rack) => setF((o) => ({ ...o, rack }))} products={products.data} />
          </div>
          <Panel title="Categorías destacadas en portada">
            {main.map((c) => (
              <label key={c.id} className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked={f.featuredCategorySlugs.includes(c.slug)} onChange={(e) => setF((o) => ({ ...o, featuredCategorySlugs: e.target.checked ? [...o.featuredCategorySlugs, c.slug] : o.featuredCategorySlugs.filter((x) => x !== c.slug) }))} />
                {c.name}
              </label>
            ))}
          </Panel>
        </div>
        {info.feedback}
        <button className={`${button} mt-3 w-full md:w-auto`} disabled={info.busy}>Guardar tienda</button>
      </form>
      <div className="mt-8">
        <Panel title={`Cuenta · ${email}`}>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            account.run(async () => {
              const { error } = await sb.auth.updateUser({ password });
              if (error) throw new Error(error.message);
              setPassword("");
            }, "Contraseña cambiada.");
          }}>
            <Field label="Nueva contraseña (mínimo 8)"><input className={input} type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            {account.feedback}
            <button className={button} disabled={account.busy}>Cambiar contraseña</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
