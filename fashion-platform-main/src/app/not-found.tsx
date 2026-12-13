import Link from "next/link";

export default function NotFound() {
  return (
    <div className="p-16 text-center">
      <p className="font-display text-3xl">Página no encontrada</p>
      <Link href="/" className="mt-6 inline-block underline">Volver a la tienda</Link>
    </div>
  );
}
