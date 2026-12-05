import { notFound } from "next/navigation";
import { LegalPage } from "@/components/store/legal";
import { getStoreBySlug } from "@/lib/repository";

export default async function LegalNoticePage({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  return (
    <LegalPage title="Aviso legal" store={store}>
      <h2 className="mt-6 font-medium">Objeto</h2>
      <p>Esta web es un catálogo informativo. No se realizan ventas ni pagos a través de ella.</p>
      <h2 className="mt-6 font-medium">Precios y disponibilidad</h2>
      <p>Son orientativos y pueden cambiar. Confírmalos con la tienda.</p>
      <h2 className="mt-6 font-medium">Contenidos</h2>
      <p>Las marcas, textos e imágenes pertenecen a sus titulares y no pueden reutilizarse sin permiso.</p>
    </LegalPage>
  );
}
