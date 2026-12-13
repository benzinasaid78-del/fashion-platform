# Plataforma de catálogo para tiendas de moda

Next.js · TypeScript · Tailwind CSS · Supabase · Vercel. Interfaz en español.
Catálogo sin pedidos ni pagos: el visitante consulta por WhatsApp, teléfono o correo.

## Base de datos (SQL Editor, en este orden)
`supabase/schema.sql` → `supabase/seed.sql` → `supabase/owner.sql` → `supabase/phase3.sql`

## Variables en Vercel
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clave pública; nunca la secreta).

## Crear una tienda para un cliente nuevo
1. Ejecutar una vez `supabase/new-store.sql`.
2. Crear su usuario en Authentication > Users (Auto Confirm User).
3. `select public.create_store('nombre-url', 'Nombre', 'correo@cliente.com');`
4. Su tienda: `/s/nombre-url`. Entra en `/admin` con su usuario.
