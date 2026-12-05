# Fashion Store Platform — Phase 2

Next.js · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage) · Vercel

## Setup
1. Supabase > SQL Editor: run `supabase/schema.sql`, then `supabase/seed.sql` (demo store).
2. Supabase > Authentication > Users: add your user.
3. SQL Editor: put your email in `supabase/owner.sql` and run it.
4. Vercel environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Redeploy.

## Pages
- `/s/maren` — storefront (reads the database)
- `/admin` — sign-in, products, photos, categories, inventory, basic settings

## Security
Row Level Security limits every write to members of that store. Only the publishable key
is used in the app. Never add the secret / service_role key.

## Not included yet
Orders, checkout, saved carts, promotions, charts, logo and color customization,
newsletter, creating additional stores from the UI.
Removed or replaced photos stay in Storage.
