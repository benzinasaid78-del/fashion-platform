import { notFound } from "next/navigation";
import { LegalPage } from "@/components/store/legal";
import { getStoreBySlug } from "@/lib/repository";

export default async function PrivacyPage({ params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) notFound();
  return (
    <LegalPage title="Política de privacidad" store={store}>
      <h2 className="mt-6 font-medium">Qué datos tratamos</h2>
      <p>El correo electrónico que escribes voluntariamente en la newsletter. Si nos contactas por WhatsApp, teléfono o correo, los datos que nos envíes para responderte.</p>
      <h2 className="mt-6 font-medium">Para qué y con qué base</h2>
      <p>Enviarte novedades (con tu consentimiento) y responder a tus consultas. No vendemos tus datos.</p>
      <h2 className="mt-6 font-medium">Proveedores</h2>
      <p>La web se aloja en Vercel y los datos en Supabase. Las tipografías se cargan desde Google Fonts. WhatsApp se rige por sus propias condiciones.</p>
      <h2 className="mt-6 font-medium">Conservación y derechos</h2>
      <p>Conservamos tu correo hasta que pidas la baja. Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad escribiendo al responsable, y reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      <h2 className="mt-6 font-medium">Almacenamiento en tu navegador</h2>
      <p>La web pública no usa cookies publicitarias ni de analítica. El área de administración guarda la sesión del propietario en su navegador.</p>
    </LegalPage>
  );
}
