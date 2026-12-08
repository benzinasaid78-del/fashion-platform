import type { ReactNode } from "react";

/** Shoes: the store frame and the page turn white, light grey and black (see globals.css). */
export function DarkZone({ children }: { children: ReactNode }) {
  return (
    <div data-zone="shoes" className="min-h-[70vh] bg-paper pb-20 text-ink">
      {children}
    </div>
  );
}

export const isShoes = (categorySlug: string) => categorySlug === "shoes" || categorySlug.startsWith("shoes-");
