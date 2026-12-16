"use client";
import { useAction, useAdmin } from "./context";
import { uploadImage } from "./data";
import { analyseRod, DEFAULT_RODS } from "@/lib/rod";
import type { RackRods } from "@/lib/types";
import { RACK_HOOK_DEFAULT, RACK_SHADOW_DEFAULT, RACK_SLEEVE_DEFAULT, RACK_WIRE_DEFAULT } from "@/lib/utils";
import { ghost, input, Panel } from "./ui";

export type RackSettings = { enabled: boolean; title: string; productIds: string[]; photos?: Record<string, string>; sizes?: Record<string, number>; lifts?: Record<string, number>; parts?: Record<string, { y?: number; len?: number; wire?: number }>; shadow?: number; rods?: RackRods; hook?: number; wire?: number; sleeve?: number };

const MAX = 40;

/** Owner controls for the home-page clothing rack: on/off, title, which products and in what order. */
export function RackPanel({ value, onChange, products }: { value: RackSettings; onChange: (v: RackSettings) => void; products: any[] }) {
  const { sb, store } = useAdmin();
  const { busy, run, feedback } = useAction();
  const active = products.filter((p) => p.status === "active");
  const picked = value.productIds.map((id) => active.find((p) => p.id === id)).filter(Boolean) as any[];
  const rest = active.filter((p) => !value.productIds.includes(p.id));
  const set = (ids: string[]) => onChange({ ...value, productIds: ids });
  const photos = value.photos ?? {};
  // the photo hung on the rack: one uploaded just for the rack (not part of the product photos), or one of the product photos, or the first photo
  const chosen = (p: any): string => photos[p.id] || p.images?.[0];
  const own = (p: any) => !!photos[p.id] && !p.images.includes(photos[p.id]);
  const sizes = value.sizes ?? {};
  const sizeOf = (id: string) => Math.min(250, Math.max(50, Number(sizes[id]) || 100));
  const setSize = (id: string, n: number) => onChange({ ...value, sizes: { ...sizes, [id]: n } });
  const lifts = value.lifts ?? {};
  const liftOf = (id: string) => Math.min(60, Math.max(-60, Number(lifts[id]) || 0));
  // per-garment tweaks of the metal sleeve; an untouched slider shows (and uses) the global value
  type Part = { y?: number; len?: number; wire?: number };
  const parts: Record<string, Part> = value.parts ?? {};
  const partDefault = (k: keyof Part) => (k === "y" ? 0 : k === "len" ? sleeve : wire);
  const partSet = (id: string, k: keyof Part) => typeof parts[id]?.[k] === "number";
  const partOf = (id: string, k: keyof Part) => (partSet(id, k) ? (parts[id][k] as number) : partDefault(k));
  const setPart = (id: string, k: keyof Part, n: number | undefined) => {
    const next: Part = { ...(parts[id] ?? {}) };
    if (n === undefined) delete next[k]; else next[k] = n;
    const all = { ...parts };
    if (Object.keys(next).length) all[id] = next; else delete all[id];
    onChange({ ...value, parts: all });
  };
  const setLift = (id: string, n: number) => onChange({ ...value, lifts: { ...lifts, [id]: n } });
  const shadow = Math.min(100, Math.max(0, typeof value.shadow === "number" && Number.isFinite(value.shadow) ? value.shadow : RACK_SHADOW_DEFAULT));
  const wire = Math.min(80, Math.max(0, typeof value.wire === "number" && Number.isFinite(value.wire) ? value.wire : RACK_WIRE_DEFAULT));
  const sleeve = Math.min(80, Math.max(10, typeof value.sleeve === "number" && Number.isFinite(value.sleeve) ? value.sleeve : RACK_SLEEVE_DEFAULT));
  const hook = Math.min(15, Math.max(0, typeof value.hook === "number" && Number.isFinite(value.hook) ? value.hook : RACK_HOOK_DEFAULT));
  const clear = (id: string) => onChange({ ...value, photos: Object.fromEntries(Object.entries(photos).filter(([k]) => k !== id)) });
  const upload = (p: any, file?: File) => {
    if (!file) return;
    run(async () => {
      const url = await uploadImage(sb, store.id, file, { cutout: true });
      onChange({ ...value, photos: { ...photos, [p.id]: url } });
    }, "Foto subida. Pulsa «Guardar» para aplicarla.");
  };
  // the rod pictures (phone and computer): the owner can replace them; the rod's position in the new picture is measured here, once, and saved with it
  const rods = value.rods ?? {};
  const uploadRod = (kind: "mobile" | "desktop", file?: File) => {
    if (!file) return;
    run(async () => {
      const geo = await analyseRod(file);
      const url = await uploadImage(sb, store.id, file);
      onChange({ ...value, rods: { ...rods, [kind]: { url, ...geo } } });
    }, "Imagen subida. Pulsa «Guardar» para aplicarla.");
  };
  const resetRod = (kind: "mobile" | "desktop") => onChange({ ...value, rods: Object.fromEntries(Object.entries(rods).filter(([k]) => k !== kind)) });
  const move = (i: number, d: number) => {
    const ids = [...value.productIds];
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    set(ids);
  };
  const opaque = (p: any) => !!chosen(p) && /\.(jpe?g)(\?|$)/i.test(chosen(p));

  const thumb = (p: any) =>
    chosen(p) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={chosen(p)} alt="" className="h-14 w-11 shrink-0 bg-[#efebe4] object-contain" />
    ) : (
      <span className="grid h-14 w-11 shrink-0 place-items-center bg-[#efebe4] text-[10px] text-muted">sin foto</span>
    );

  return (
    <Panel title="Percha de ropa en portada">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value.enabled} onChange={(e) => onChange({ ...value, enabled: e.target.checked })} />
        Mostrar la percha en la página principal
      </label>
      <label className="mt-3 block text-xs uppercase tracking-widest text-muted">
        Título
        <input className={`${input} mt-1 normal-case tracking-normal`} value={value.title} maxLength={60} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </label>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-widest text-muted">Sombra de las prendas en la pared</span>
          <span className="flex items-center gap-2">
            <span className="tabular-nums text-ink">{shadow === 0 ? "sin sombra" : `${shadow}%`}</span>
            {shadow !== RACK_SHADOW_DEFAULT && <button type="button" className="text-muted underline" onClick={() => onChange({ ...value, shadow: RACK_SHADOW_DEFAULT })}>restablecer</button>}
          </span>
        </div>
        <input type="range" min={0} max={100} step={5} value={shadow} onChange={(e) => onChange({ ...value, shadow: Number(e.target.value) })} className="mt-1 block w-full" aria-label="Intensidad de la sombra de las prendas en la pared" />
        <p className="mt-1 text-xs text-muted">0 = sin sombra · 100 = la sombra intensa de antes. Afecta a todas las prendas de la percha.</p>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-widest text-muted">Cable negro visible</span>
          <span className="flex items-center gap-2">
            <span className="tabular-nums text-ink">{wire}</span>
            {wire !== RACK_WIRE_DEFAULT && <button type="button" className="text-muted underline" onClick={() => onChange({ ...value, wire: RACK_WIRE_DEFAULT })}>restablecer</button>}
          </span>
        </div>
        <input type="range" min={0} max={80} step={1} value={wire} onChange={(e) => onChange({ ...value, wire: Number(e.target.value) })} className="mt-1 block w-full" aria-label="Cable negro visible" />
        <p className="mt-1 text-xs text-muted">Largo del cable negro que sale del cuello de la percha de madera y entra en la pieza metálica. 0 = sin cable visible. Afecta a todas las prendas.</p>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-widest text-muted">Largo de la pieza metálica</span>
          <span className="flex items-center gap-2">
            <span className="tabular-nums text-ink">{sleeve}</span>
            {sleeve !== RACK_SLEEVE_DEFAULT && <button type="button" className="text-muted underline" onClick={() => onChange({ ...value, sleeve: RACK_SLEEVE_DEFAULT })}>restablecer</button>}
          </span>
        </div>
        <input type="range" min={10} max={80} step={1} value={sleeve} onChange={(e) => onChange({ ...value, sleeve: Number(e.target.value) })} className="mt-1 block w-full" aria-label="Largo de la pieza metálica" />
        <p className="mt-1 text-xs text-muted">Alarga o acorta la pieza metálica que cuelga de la barra. Las prendas bajan o suben con ella.</p>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-widest text-muted">Cable del gancho (recorte)</span>
          <span className="flex items-center gap-2">
            <span className="tabular-nums text-ink">{hook === 0 ? "sin recorte" : `${hook}%`}</span>
            {hook !== RACK_HOOK_DEFAULT && <button type="button" className="text-muted underline" onClick={() => onChange({ ...value, hook: RACK_HOOK_DEFAULT })}>restablecer</button>}
          </span>
        </div>
        <input type="range" min={0} max={15} step={1} value={hook} onChange={(e) => onChange({ ...value, hook: Number(e.target.value) })} className="mt-1 block w-full" aria-label="Cuánto cable del gancho se oculta" />
        <p className="mt-1 text-xs text-muted">Acorta el cable que sube de la percha hasta la barra, para que cuelgue más cerca de ella. 0 = el cable entero de la foto. Afecta a todas las prendas con foto propia de percha.</p>
      </div>
      <div className="mt-4 border border-line bg-[#faf8f4] p-3">
        <p className="text-xs uppercase tracking-widest text-muted">Barra y fondo de la percha</p>
        <p className="mt-1 text-xs text-muted">Una imagen para el móvil y otra para el ordenador. Debe ser una barra horizontal sobre fondo blanco liso, que cruce la imagen de lado a lado. El móvil usa una imagen vertical (2:3) y el ordenador una apaisada (21:9).</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(["mobile", "desktop"] as const).map((kind) => {
            const custom = rods[kind]?.url;
            return (
              <div key={kind} className="min-w-0 border border-line bg-surface p-2">
                <p className="text-xs uppercase tracking-widest text-muted">{kind === "mobile" ? "Móvil y tableta" : "Ordenador"}</p>
                <div className={`mt-2 overflow-hidden border border-line bg-white ${kind === "mobile" ? "mx-auto aspect-[2/3] max-h-40" : "aspect-[21/9] w-full"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={custom || DEFAULT_RODS[kind].url} alt="" className="h-full w-full object-contain" />
                </div>
                <p className="mt-1 text-center text-xs text-muted">{custom ? "Imagen propia" : "Imagen original"}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <label className={`${ghost} cursor-pointer`}>
                    Cambiar imagen
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={(e) => { uploadRod(kind, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  {custom && <button type="button" className={ghost} onClick={() => resetRod(kind)}>Usar la original</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        Elige hasta {MAX} productos activos. Quedan colgados en este orden. Se ven mejor con fotos de fondo transparente: al subir una foto deja marcada la opción «Ajustar la foto automáticamente». La «Foto de la percha» es solo para la percha y no aparece entre las fotos del producto.
      </p>

      <h3 className="mt-4 text-xs uppercase tracking-widest text-muted">En la percha ({picked.length}/{MAX})</h3>
      {picked.length === 0 && <p className="mt-2 text-sm text-muted">Todavía no hay prendas. Añade productos de la lista de abajo.</p>}
      <ul className="mt-2 space-y-2">
        {picked.map((p, i) => (
          <li key={p.id} className="border border-line text-sm">
            <div className="flex items-center gap-3 p-2">
              {thumb(p)}
              <div className="min-w-0 flex-1">
                <p className="truncate">{p.name}</p>
                {opaque(p) && <p className="mt-0.5 text-xs text-sale">Foto con fondo: pulsa «Ajustar las fotos ya subidas» en el producto.</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" className={`${ghost} !px-3`} disabled={i === 0} aria-label="Subir" onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={`${ghost} !px-3`} disabled={i === picked.length - 1} aria-label="Bajar" onClick={() => move(i, 1)}>↓</button>
                <button type="button" className={`${ghost} !px-3`} aria-label="Quitar de la percha" onClick={() => set(value.productIds.filter((id) => id !== p.id))}>✕</button>
              </div>
            </div>
            <div className="space-y-3 border-t border-line bg-[#faf8f4] p-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-widest text-muted">Tamaño</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-ink">{sizeOf(p.id)}%</span>
                    {sizeOf(p.id) !== 100 && <button type="button" className="text-muted underline" onClick={() => setSize(p.id, 100)}>restablecer</button>}
                  </span>
                </div>
                <input type="range" min={50} max={250} step={5} value={sizeOf(p.id)} onChange={(e) => setSize(p.id, Number(e.target.value))} className="mt-1 block w-full" aria-label={`Tamaño de ${p.name} en la percha`} />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-widest text-muted">Altura del gancho</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-ink">{liftOf(p.id)}</span>
                    {liftOf(p.id) !== 0 && <button type="button" className="text-muted underline" onClick={() => setLift(p.id, 0)}>restablecer</button>}
                  </span>
                </div>
                <input type="range" min={-60} max={60} step={2} value={liftOf(p.id)} onChange={(e) => setLift(p.id, Number(e.target.value))} className="mt-1 block w-full" aria-label={`Altura del gancho de ${p.name} en la percha`} />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-widest text-muted">Posición de la pieza metálica</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-ink">{partOf(p.id, "y")}</span>
                    {partSet(p.id, "y") && <button type="button" className="text-muted underline" onClick={() => setPart(p.id, "y", undefined)}>restablecer</button>}
                  </span>
                </div>
                <input type="range" min={-40} max={40} step={1} value={partOf(p.id, "y")} onChange={(e) => setPart(p.id, "y", Number(e.target.value))} className="mt-1 block w-full" aria-label={`Posición de la pieza metálica de ${p.name}`} />
                <p className="mt-1 text-xs text-muted">Sube (−) o baja (+) solo la pieza metálica de esta prenda, sin mover la prenda.</p>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-widest text-muted">Largo de la pieza metálica</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-ink">{partOf(p.id, "len")}</span>
                    {partSet(p.id, "len") && <button type="button" className="text-muted underline" onClick={() => setPart(p.id, "len", undefined)}>restablecer</button>}
                  </span>
                </div>
                <input type="range" min={10} max={80} step={1} value={partOf(p.id, "len")} onChange={(e) => setPart(p.id, "len", Number(e.target.value))} className="mt-1 block w-full" aria-label={`Largo de la pieza metálica de ${p.name}`} />
                <p className="mt-1 text-xs text-muted">Solo para esta prenda; si no la tocas usa el valor general.</p>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-widest text-muted">Cable negro visible</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-ink">{partOf(p.id, "wire")}</span>
                    {partSet(p.id, "wire") && <button type="button" className="text-muted underline" onClick={() => setPart(p.id, "wire", undefined)}>restablecer</button>}
                  </span>
                </div>
                <input type="range" min={0} max={80} step={1} value={partOf(p.id, "wire")} onChange={(e) => setPart(p.id, "wire", Number(e.target.value))} className="mt-1 block w-full" aria-label={`Cable negro visible de ${p.name}`} />
                <p className="mt-1 text-xs text-muted">Solo para esta prenda; si no lo tocas usa el valor general.</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted">Foto de la percha</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <label className={`${ghost} cursor-pointer`}>
                    {own(p) ? "Cambiar foto" : "Subir foto de lado"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={(e) => { upload(p, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  {own(p) && <button type="button" className={ghost} onClick={() => clear(p.id)}>Quitar foto</button>}
                </div>
                {!own(p) && p.images?.length > 1 && (
                  <div className="mt-2 flex max-w-full gap-1.5 overflow-x-auto">
                    {p.images.map((src: string, k: number) => (
                      <button key={src} type="button" aria-label={`Usar la foto ${k + 1}`} aria-pressed={chosen(p) === src} onClick={() => onChange({ ...value, photos: { ...photos, [p.id]: src } })} className={`h-12 w-10 shrink-0 bg-[#efebe4] ${chosen(p) === src ? "ring-2 ring-ink" : "opacity-70"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="h-full w-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {feedback}
      <h3 className="mt-5 text-xs uppercase tracking-widest text-muted">Productos disponibles</h3>
      {rest.length === 0 && <p className="mt-2 text-sm text-muted">No quedan productos activos por añadir.</p>}
      <ul className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
        {rest.map((p) => (
          <li key={p.id} className="flex items-center gap-3 border border-line p-2 text-sm">
            {thumb(p)}
            <span className="min-w-0 flex-1 truncate">{p.name}</span>
            <button type="button" className={ghost} disabled={picked.length >= MAX} onClick={() => set([...value.productIds, p.id])}>Añadir</button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
