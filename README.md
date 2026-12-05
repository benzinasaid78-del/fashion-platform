# Plataforma de catálogo para tiendas de moda

Next.js · TypeScript · Tailwind CSS · Supabase · Vercel. Interfaz en español.
Catálogo sin pedidos ni pagos: el visitante consulta por WhatsApp, teléfono o correo.

## Base de datos (SQL Editor, en este orden)
`supabase/schema.sql` → `supabase/seed.sql` → `supabase/owner.sql` → `supabase/phase3.sql`

## Variables en Vercel
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clave pública; nunca la secreta).
