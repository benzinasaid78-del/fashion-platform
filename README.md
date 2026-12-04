# Fashion Store Platform — Phase 1

Next.js (App Router) · TypeScript · Tailwind CSS · deploy on Vercel.

## Pages
- `/s/maren` — demo storefront (`/s/<store-slug>` for each future store)
- `/admin` — dashboard preview, read only

## Deploy
1. Push the contents of this folder to a GitHub repository (`package.json` at the root).
2. In Vercel: New Project → import the repository → Deploy. No environment variables yet.

## Run locally
    npm install
    npm run dev

## Structure
- `src/lib/types.ts` — data model; every record carries `storeId`
- `src/lib/repository.ts` — the only data access point (replaced in Phase 2)
- `src/lib/sample-data.ts` — fictional demo data
- `src/components/store`, `src/components/admin` — UI
- `src/app` — routes

## Not included yet
Database, authentication, security rules, editing in the dashboard, image upload,
checkout, saved carts, newsletter. The cart empties on page reload.
`/admin` is public in this phase and shows sample data only.
