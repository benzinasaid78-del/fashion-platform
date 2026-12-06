import type { CSSProperties, ReactNode } from "react";

// Re-colours the design tokens for everything inside, so existing components turn dark without changes.
const dark = {
  "--color-paper": "#0b0b0b",
  "--color-ink": "#f4f1ec",
  "--color-surface": "#161616",
  "--color-muted": "#9a958d",
  "--color-line": "#2a2927",
  "--color-beige": "#1c1b19",
  "--color-sale": "#e8806a",
} as CSSProperties;

/** Shoes: a dark, full-width band between the light header and footer. */
export function DarkZone({ children }: { children: ReactNode }) {
  return (
    <div data-zone="dark" className="min-h-[70vh] bg-paper pb-20 text-ink" style={dark}>
      {children}
    </div>
  );
}

export const isShoes = (categorySlug: string) => categorySlug === "shoes" || categorySlug.startsWith("shoes-");
