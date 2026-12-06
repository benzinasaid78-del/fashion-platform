// Shown only if a page takes longer than half a second; quick loads never flash anything.
export default function Loading() {
  return <div role="status" aria-label="Cargando" className="late skeleton fixed inset-x-0 top-0 z-50 h-0.5" />;
}
