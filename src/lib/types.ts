// Every store-owned record carries storeId so data stays separated per store.
export type ID = string;

export interface Store {
  id: ID;
  slug: string;
  name: string;
  currency: string;
  locale: string;
  tagline: string;
  logo?: string;
  whatsapp?: string;
  hours?: string;
  mapUrl?: string;
  legalName?: string;
  taxId?: string;
  email: string;
  phone: string;
  address: string;
  social: { instagram: string; facebook: string; tiktok: string };
  colors: { ink: string; paper: string; accent: string };
  hero: { eyebrow: string; title: string; text: string; cta: string; categorySlug: string; image?: string; /** banner picture for phones (optional) */ mobileImage?: string };
  promo: { title: string; text: string; categorySlug: string; image?: string };
  featuredCategorySlugs: string[];
  /** Interactive clothing rack on the home page (managed from Ajustes). Off unless the owner enables it. */
  /** Running text bar above the header. Empty text = built from opening hours, address and phone. */
  ticker?: { enabled: boolean; text: string };
  rack?: { enabled: boolean; title: string; productIds: string[]; /** photo hung on the rack, by product id (default: the first photo) */ photos?: Record<string, string>; /** how big each garment looks on the rack, in %, by product id (default 100) */ sizes?: Record<string, number>; /** extra lift of each garment on the rack, in px (+ down, - up), by product id (default 0) */ lifts?: Record<string, number>; /** strength of the garments' shadow on the wall, 0-100 (default RACK_SHADOW_DEFAULT) */ shadow?: number; /** the owner's own rod pictures (default: the ones in public/rack) */ rods?: RackRods; /** wire of the hook hidden, in % of the garment photo's height (default RACK_HOOK_DEFAULT) */ hook?: number; /** per garment: tweaks of its metal sleeve (y: move it, len: its length, wire: visible black wire; tenths of the rod's half-thickness) */ parts?: Record<string, { y?: number; len?: number; wire?: number }>; /** visible wire under the metal sleeve, 0-80 (default RACK_WIRE_DEFAULT) */ wire?: number; /** length of the metal sleeve, 10-80 (default RACK_SLEEVE_DEFAULT) */ sleeve?: number };
}

/** A rod picture the owner uploaded (a rod on a plain white background) and where the rod is in it; every number is a fraction of the picture's width, except ratio = height / width (see lib/rod.ts). */
export type RodArt = { url: string; edge: number; mid: number; shift: number; ratio: number; half: number };
export type RackRods = { mobile?: RodArt; desktop?: RodArt };

/** Clothing-rack settings as saved in the store settings. Loose on purpose so older helper files that import it keep compiling. */
export type RackSettings = {
  enabled: boolean;
  title: string;
  subtitle: string;
  productIds: string[];
  photos?: Record<string, string>;
  sizes?: Record<string, number>;
  [key: string]: any;
};

export interface Category {
  id: ID;
  storeId: ID;
  parentId: ID | null;
  name: string;
  slug: string;
  order: number;
  /** picture chosen by the owner for this category (home page tiles) */
  image?: string;
}

export type Size = string;

export interface Color {
  name: string;
  hex: string;
}

/** One size + colour combination, with its own stock. */
export interface Variant {
  id: ID;
  color: string;
  size: Size;
  stock: number;
}

export type ProductStatus = "active" | "draft" | "archived";

export type Silhouette = "dress" | "tee" | "shirt" | "trousers" | "jacket" | "skirt" | "knit" | "shoe" | "bag" | "belt" | "hat" | "watch";

export interface Product {
  id: ID;
  storeId: ID;
  slug: string;
  name: string;
  brand: string;
  description: string;
  sku: string;
  categoryId: ID;
  price: number;
  salePrice: number | null;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  unitsSold: number;
  createdAt: string;
  silhouette: Silhouette;
  /** Real photo URLs. Empty in the demo: an illustration is drawn instead. */
  images: string[];
  /** Photos of one colour (keyed by colour name); a colour without its own photos shows the general ones. */
  colorImages?: Record<string, string[]>;
  /** zoom of each photo inside its frame, by photo address (1 = normal) */
  imageZoom?: Record<string, number>;
  colors: Color[];
  sizes: Size[];
  variants: Variant[];
}

export interface Promotion {
  id: ID;
  storeId: ID;
  name: string;
  percent: number;
  startsOn: string;
  endsOn: string;
  scope: string;
}

export interface StockAdjustment {
  id: ID;
  storeId: ID;
  productName: string;
  color: string;
  size: Size;
  change: number;
  reason: string;
  createdAt: string;
}
