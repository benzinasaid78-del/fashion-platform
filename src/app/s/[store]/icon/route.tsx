import { ImageResponse } from "next/og";
import { getStoreBySlug } from "@/lib/repository";

export const revalidate = 300;

/** App icon: the store's initial on its own ink colour. m=1 leaves extra margin for maskable (round/rounded) icons. */
export async function GET(req: Request, { params }: { params: Promise<{ store: string }> }) {
  const store = await getStoreBySlug((await params).store);
  if (!store) return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const size = url.searchParams.get("s") === "192" ? 192 : 512;
  const maskable = url.searchParams.get("m") === "1";
  const letter = (store.name.trim()[0] ?? "M").toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: store.colors.ink, color: store.colors.paper, fontSize: size * (maskable ? 0.42 : 0.6), fontFamily: "serif", fontWeight: 700 }}>
        {letter}
      </div>
    ),
    { width: size, height: size },
  );
}
