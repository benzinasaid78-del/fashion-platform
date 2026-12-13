import { getStoreBySlug } from "@/lib/repository";

export const revalidate = 300;

export async function GET(_req: Request, { params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) return new Response("Not found", { status: 404 });
  const base = `/s/${store.slug}`;
  const body = {
    name: store.name,
    short_name: store.name.slice(0, 12),
    description: store.tagline,
    lang: "es",
    start_url: `${base}?source=app`,
    scope: `${base}/`,
    display: "standalone",
    background_color: store.colors.paper,
    theme_color: store.colors.paper,
    icons: [
      { src: `${base}/icon?s=192`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${base}/icon?s=512`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${base}/icon?s=512&m=1`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/manifest+json", "cache-control": "public, max-age=300" } });
}
