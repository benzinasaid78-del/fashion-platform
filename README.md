# Plataforma de tiendas de moda — Fase 3

Next.js · TypeScript · Tailwind CSS · Supabase · Vercel. Interfaz en español.

## Base de datos (SQL Editor, en este orden)
`supabase/schema.sql` → `supabase/seed.sql` → `supabase/owner.sql` → `supabase/phase3.sql`

## Variables en Vercel
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clave pública; nunca la secreta).

## Pedidos
Sin pago online. `place_order` calcula precios y descuenta stock en la base de datos;
anular un pedido devuelve las unidades. Límite: 10 unidades por artículo, 3 pedidos por
teléfono y hora, 60 por tienda y hora.

## Pendiente
Pruebas completas (fase 4), avisos de nuevos pedidos, protección anti-bots, páginas legales
(privacidad, condiciones, cookies), alta de nuevas tiendas desde la interfaz.
